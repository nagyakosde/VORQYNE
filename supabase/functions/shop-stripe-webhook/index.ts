import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  commerceEnabled,
  jsonResponse,
  SHOP_CORS_HEADERS,
} from "../_shared/shopCatalog.ts";

function hex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string,
) {
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((part) => {
      const [key, ...rest] = part.trim().split("=");
      return [key, rest.join("=")];
    }),
  );
  const timestamp = Number(parts.t);
  const signature = String(parts.v1 || "");
  if (!Number.isFinite(timestamp) || !signature) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(webhookSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${timestamp}.${rawBody}`),
    ),
  );
  return timingSafeEqual(hex(digest), signature);
}

function printfulRecipient(session: any) {
  const shipping = session.shipping_details || session.collected_information?.shipping_details;
  const address = shipping?.address || {};
  return {
    name: shipping?.name || session.customer_details?.name || "",
    address1: address.line1 || "",
    address2: address.line2 || "",
    city: address.city || "",
    state_code: address.state || "",
    country_code: address.country || "",
    zip: address.postal_code || "",
    email: session.customer_details?.email || session.customer_email || "",
    phone: session.customer_details?.phone || "",
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: SHOP_CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "POST szükséges." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!supabaseUrl || !serviceKey || !webhookSecret) {
    return jsonResponse({ error: "Webhook nincs beállítva." }, 503);
  }

  const rawBody = await req.text();
  const signature = req.headers.get("stripe-signature") || "";
  if (!(await verifyStripeSignature(rawBody, signature, webhookSecret))) {
    return jsonResponse({ error: "Érvénytelen Stripe-aláírás." }, 400);
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Érvénytelen esemény." }, 400);
  }

  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded"
  ) {
    return jsonResponse({ received: true, ignored: true });
  }

  const session = event.data?.object || {};
  if (session.payment_status !== "paid") {
    return jsonResponse({ received: true, unpaid: true });
  }

  const db = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });
  const orderId = String(session.metadata?.order_id || session.client_reference_id || "");
  let query = db.from("shop_orders").select("*");
  query = orderId
    ? query.eq("id", orderId)
    : query.eq("stripe_checkout_session_id", String(session.id || ""));
  const { data: order, error: orderError } = await query.maybeSingle();
  if (orderError || !order) {
    return jsonResponse({ error: "A rendelés nem található." }, 404);
  }

  // Idempotency: Stripe may deliver the same event more than once.
  if (order.printful_order_id) {
    return jsonResponse({ received: true, duplicate: true });
  }

  const shippingCents = Number(session.shipping_cost?.amount_total ?? NaN);
  const { error: paidError } = await db.from("shop_orders").update({
    status: "paid",
    fulfillment_status: commerceEnabled() ? "printful_pending" : "blocked_disabled",
    stripe_checkout_session_id: session.id,
    stripe_payment_intent_id: session.payment_intent || null,
    customer_email: session.customer_details?.email || session.customer_email || order.customer_email,
    shipping_address: session.shipping_details || session.collected_information?.shipping_details || null,
    shipping_cents: Number.isFinite(shippingCents) ? shippingCents : null,
    total_cents: Number.isFinite(Number(session.amount_total))
      ? Number(session.amount_total)
      : null,
    paid_at: new Date().toISOString(),
    last_error: commerceEnabled()
      ? null
      : "Payment recorded while commerce is disabled; Printful order not created.",
  }).eq("id", order.id);
  if (paidError) {
    return jsonResponse({ error: "A fizetés rögzítése nem sikerült." }, 500);
  }

  if (!commerceEnabled()) {
    return jsonResponse({ received: true, fulfillment: "blocked_disabled" });
  }

  const printfulToken = Deno.env.get("PRINTFUL_API_TOKEN");
  const printfulStoreId = Deno.env.get("PRINTFUL_STORE_ID");
  if (!printfulToken || !printfulStoreId) {
    await db.from("shop_orders").update({
      fulfillment_status: "printful_failed",
      last_error: "Printful secrets are missing.",
    }).eq("id", order.id);
    return jsonResponse({ received: true, fulfillment: "not_configured" });
  }

  const { data: items, error: itemsError } = await db
    .from("shop_order_items")
    .select("*")
    .eq("order_id", order.id);
  if (itemsError || !items?.length) {
    await db.from("shop_orders").update({
      fulfillment_status: "printful_failed",
      last_error: "Order items could not be loaded.",
    }).eq("id", order.id);
    return jsonResponse({ received: true, fulfillment: "items_missing" });
  }

  if (items.some((item: any) => !item.printful_sync_variant_id)) {
    await db.from("shop_orders").update({
      fulfillment_status: "printful_failed",
      last_error: "Printful sync variant ID is missing for an order item.",
    }).eq("id", order.id);
    return jsonResponse({ received: true, fulfillment: "catalog_not_synced" });
  }

  const recipient = printfulRecipient(session);
  if (!recipient.name || !recipient.address1 || !recipient.city || !recipient.country_code || !recipient.zip) {
    await db.from("shop_orders").update({
      fulfillment_status: "printful_failed",
      last_error: "Shipping recipient is incomplete.",
    }).eq("id", order.id);
    return jsonResponse({ received: true, fulfillment: "recipient_incomplete" });
  }

  const printfulResponse = await fetch(
    `https://api.printful.com/orders?store_id=${encodeURIComponent(printfulStoreId)}&confirm=1`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${printfulToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        external_id: order.id,
        recipient,
        items: items.map((item: any) => ({
          sync_variant_id: item.printful_sync_variant_id,
          quantity: item.quantity,
        })),
      }),
    },
  );
  const printfulBody = await printfulResponse.json().catch(() => ({}));
  const printfulOrderId = printfulBody?.result?.id || printfulBody?.id || null;
  if (!printfulResponse.ok || !printfulOrderId) {
    await db.from("shop_orders").update({
      fulfillment_status: "printful_failed",
      last_error: `Printful order creation failed with HTTP ${printfulResponse.status}.`,
    }).eq("id", order.id);
    // Return 200 after recording the paid order to avoid duplicate Stripe
    // retries creating repeated fulfillment attempts; retry manually/admin.
    return jsonResponse({ received: true, fulfillment: "printful_failed" });
  }

  await db.from("shop_orders").update({
    fulfillment_status: "printful_created",
    printful_order_id: printfulOrderId,
    last_error: null,
  }).eq("id", order.id);

  return jsonResponse({ received: true, fulfillment: "printful_created" });
});
