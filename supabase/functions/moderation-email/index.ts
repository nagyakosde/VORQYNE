import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// Automatikus tiltási e-mail. Ingyenes útvonal: Resend free tier.
// Szükséges Supabase secret-ek (soha nem kliensbe):
//   RESEND_API_KEY, MODERATION_EMAIL_FROM (pl. "VORQYNE <noreply@vorqyne.app>")
// Secret nélkül a levél pending marad az outboxban, nem vész el.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST required" }), { status: 405, headers: cors });
  try {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!jwt) return new Response(JSON.stringify({ error: "Bejelentkezés szükséges." }), { status: 401, headers: cors });
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: "Bearer " + jwt } }, auth: { persistSession: false },
    });
    const { data: userData, error: authError } = await userClient.auth.getUser();
    if (authError || !userData.user) return new Response(JSON.stringify({ error: "Érvénytelen bejelentkezés." }), { status: 401, headers: cors });
    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { data: profile } = await db.from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
    if (profile?.role !== "owner") return new Response(JSON.stringify({ error: "Csak az OWNER küldhet moderációs e-mailt." }), { status: 403, headers: cors });

    const body = await req.json().catch(() => ({}));
    const actionId = String(body.actionId || "");
    let query = db.from("moderation_email_outbox").select("*").in("status", ["pending", "failed"]).lt("attempts", 5).order("created_at").limit(20);
    if (actionId) query = db.from("moderation_email_outbox").select("*").eq("action_id", actionId).in("status", ["pending", "failed"]).lt("attempts", 5);
    const { data: rows, error } = await query;
    if (error) throw error;

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const from = Deno.env.get("MODERATION_EMAIL_FROM");
    if (!resendKey || !from) {
      return new Response(JSON.stringify({
        pending: rows?.length ?? 0,
        error: "Az e-mail küldő még nincs beállítva (RESEND_API_KEY és MODERATION_EMAIL_FROM secret szükséges). A levelek pending állapotban várnak.",
      }), { status: 503, headers: cors });
    }
    let sent = 0;
    for (const row of rows ?? []) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [row.to_email], subject: row.subject, text: row.body }),
      });
      if (res.ok) {
        await db.from("moderation_email_outbox")
          .update({ status: "sent", sent_at: new Date().toISOString(), attempts: row.attempts + 1 })
          .eq("id", row.id);
        sent++;
      } else {
        await db.from("moderation_email_outbox")
          .update({ status: "failed", attempts: row.attempts + 1, last_error: (await res.text()).slice(0, 500) })
          .eq("id", row.id);
      }
    }
    return new Response(JSON.stringify({ sent, pending: (rows?.length ?? 0) - sent, retry: "failed levelek legfeljebb 5 kísérletig újrapróbálhatók; backlog actionId nélkül is feldolgozható" }), { headers: cors });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Szerverhiba." }), { status: 400, headers: cors });
  }
});
