import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  commerceEnabled,
  findShopVariant,
  jsonResponse,
  SHOP_CORS_HEADERS,
} from "../_shared/shopCatalog.ts";

type RequestedItem = {
  productId?: unknown;
  variantId?: unknown;
  colorId?: unknown;
  quantity?: unknown;
};

const EU_SHIPPING_COUNTRIES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE",
];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: SHOP_CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "POST szükséges." }, 405);
  }

  // Hard safety gate. Ákos's condition: no live sale before Gewerbe + ELSTER.
  if (!commerceEnabled()) {
    return jsonResponse({
      error: "A webshop rendelése még nem éles.",
      code: "COMMERCE_DISABLED",
    }, 503);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
  const successUrl = Deno.env.get("SHOP_SUCCESS_URL");
  const cancelUrl = Deno.env.get("SHOP_CANCEL_URL");
  if (
    !supabaseUrl || !anonKey || !serviceKey || !stripeSecretKey ||
    !successUrl || !cancelUrl
  ) {
    return jsonResponse({
      error: "A fizetési kapcsolat szerveroldali beállítása hiányos.",
      code: "CHECKOUT_NOT_CONFIGURED",
    }, 503);
  }

  const authHeader = req.headers.get("Authorization") || "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "");
  if (!jwt) return jsonResponse({ error: "Bejelentkezés szükséges." }, 401);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false },
  });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  if (authError || !userData.user) {
    return jsonResponse({ error: "Érvénytelen bejelentkezés." }, 401);
  }

  let body: { items?: RequestedItem[] };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Érvénytelen kérés." }, 400);
  }

  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) {
    return jsonResponse({ error: "A kosár üres vagy túl nagy." }, 400);
  }

  const validated = [];
  const seen = new Set<string>();
  for (const raw of body.items) {
    const productId = String(raw.productId || "");
    const variantId = String(raw.variantId || "");
    const colorId = String(raw.colorId || "");
    const quantity = Math.floor(Number(raw.quantity));
    const key = `${productId}:${variantId}:${colorId}`;
    if (seen.has(key)) {
      return jsonResponse({ error: "Ismétlődő kosártétel." }, 400);
    }
    seen.add(key);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 10) {
      return jsonResponse({ error: "Érvénytelen darabszám." }, 400);
    }

    const { product, variant, color } = findShopVariant(productId, variantId, colorId);
    if (!product || !variant || !color) {
      return jsonResponse({ error: "Ismeretlen termék vagy változat." }, 400);
    }
    if (
      !color.confirmed ||
      variant.exactPriceCents === null ||
      variant.printfulSyncVariantId === null
    ) {
      return jsonResponse({
        error: "A termék pontos ára vagy Printful-változata még nincs szinkronizálva.",
        code: "CATALOG_NOT_SYNCED",
      }, 503);
    }

    validated.push({ product, variant, color, quantity });
  }

  const subtotalCents = validated.reduce(
    (sum, item) => sum + item.variant.exactPriceCents! * item.quantity,
    0,
  );
  const db = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const { data: order, error: orderError } = await db
    .from("shop_orders")
    .insert({
      user_id: userData.user.id,
      status: "pending_payment",
      fulfillment_status: "not_started",
      currency: "eur",
      subtotal_cents: subtotalCents,
      customer_email: userData.user.email || null,
    })
    .select("id")
    .single();
  if (orderError || !order) {
    return jsonResponse({ error: "A rendelés előkészítése nem sikerült." }, 500);
  }

  const { error: itemsError } = await db.from("shop_order_items").insert(
    validated.map((item) => ({
      order_id: order.id,
      product_id: item.product.id,
      variant_id: item.variant.id,
      color_id: item.color.id,
      color_label: item.color.label,
      product_name: item.product.name,
      variant_label: item.variant.label,
      quantity: item.quantity,
      unit_amount_cents: item.variant.exactPriceCents,
      printful_sync_variant_id: item.variant.printfulSyncVariantId,
    })),
  );
  if (itemsError) {
    await db.from("shop_orders").delete().eq("id", order.id);
    return jsonResponse({ error: "A rendelési tételek mentése nem sikerült." }, 500);
  }

  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("client_reference_id", order.id);
  form.set("metadata[order_id]", order.id);
  form.set("metadata[user_id]", userData.user.id);
  form.set("payment_intent_data[metadata][order_id]", order.id);
  if (userData.user.email) form.set("customer_email", userData.user.email);
  EU_SHIPPING_COUNTRIES.forEach((country, index) => {
    form.set(`shipping_address_collection[allowed_countries][${index}]`, country);
  });
  // Shipping rates are deliberately not guessed here. Configure verified
  // Stripe shipping rates / Printful shipping calculation before enabling.
  validated.forEach((item, index) => {
    form.set(`line_items[${index}][quantity]`, String(item.quantity));
    form.set(`line_items[${index}][price_data][currency]`, "eur");
    form.set(
      `line_items[${index}][price_data][unit_amount]`,
      String(item.variant.exactPriceCents),
    );
    form.set(
      `line_items[${index}][price_data][product_data][name]`,
      `${item.product.name} · ${item.color.label} · ${item.variant.label}`,
    );
  });

  const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeSecretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `vorqyne-shop-order-${order.id}`,
    },
    body: form,
  });
  const stripeBody = await stripeResponse.json().catch(() => ({}));
  if (!stripeResponse.ok || !stripeBody.id || !stripeBody.url) {
    await db.from("shop_orders").update({
      status: "payment_failed",
      last_error: "Stripe Checkout session creation failed.",
    }).eq("id", order.id);
    return jsonResponse({ error: "A fizetési oldal létrehozása nem sikerült." }, 502);
  }

  const { error: updateError } = await db.from("shop_orders").update({
    stripe_checkout_session_id: stripeBody.id,
  }).eq("id", order.id);
  if (updateError) {
    return jsonResponse({ error: "A fizetési kapcsolat mentése nem sikerült." }, 500);
  }

  return jsonResponse({ orderId: order.id, checkoutUrl: stripeBody.url });
});
