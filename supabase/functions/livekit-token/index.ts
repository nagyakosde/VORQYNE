import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function b64url(input: Uint8Array | string) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function signToken(apiKey: string, apiSecret: string, identity: string, room: string, canPublish: boolean) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: apiKey, sub: identity, nbf: now - 5, iat: now, exp: now + 4 * 60 * 60,
    video: { roomJoin: true, room, canPublish, canSubscribe: true, canPublishData: true }
  }));
  const data = header + "." + payload;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(apiSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
  return data + "." + b64url(signature);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "POST required" }), { status: 405, headers: cors });
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "");
    if (!jwt) return new Response(JSON.stringify({ error: "Bejelentkezés szükséges." }), { status: 401, headers: cors });
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const livekitUrl = Deno.env.get("LIVEKIT_URL");
    const livekitKey = Deno.env.get("LIVEKIT_API_KEY");
    const livekitSecret = Deno.env.get("LIVEKIT_API_SECRET");
    if (!livekitUrl || !livekitKey || !livekitSecret) {
      return new Response(JSON.stringify({ error: "A LiveKit Cloud kulcsok még nincsenek beállítva a Supabase titkos beállításai között." }), { status: 503, headers: cors });
    }
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: "Bearer " + jwt } }, auth: { persistSession: false } });
    const { data: userData, error: authError } = await userClient.auth.getUser();
    if (authError || !userData.user) return new Response(JSON.stringify({ error: "Érvénytelen bejelentkezés." }), { status: 401, headers: cors });
    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { data: actor } = await db.from("profiles").select("banned_until,live_banned_until").eq("id", userData.user.id).maybeSingle();
    const now = Date.now();
    const banned = actor?.banned_until && (actor.banned_until === "infinity" || Date.parse(actor.banned_until) > now);
    if (banned) return new Response(JSON.stringify({ error: "Fiókod tiltva van." }), { status: 403, headers: cors });
    const body = await req.json();
    if (String(body.action || "") === "start" && actor?.live_banned_until && (actor.live_banned_until === "infinity" || Date.parse(actor.live_banned_until) > now)) {
      return new Response(JSON.stringify({ error: "LIVE indítási jogod tiltva van." }), { status: 403, headers: cors });
    }
    const action = String(body.action || "");
    let sessionId = String(body.sessionId || "");
    let canPublish = false;

    if (action === "start") {
      const title = String(body.title || "VORQYNE LIVE").trim().slice(0, 80) || "VORQYNE LIVE";
      const category = String(body.category || "Közösség").trim().slice(0, 40) || "Közösség";
      const { data: existing } = await db.from("live_sessions").select("id").eq("host_id", userData.user.id).eq("status", "live").maybeSingle();
      if (existing) {
        const { error } = await db.from("live_sessions").update({ title, category, started_at: new Date().toISOString(), ended_at: null }).eq("id", existing.id);
        if (error) throw error;
        sessionId = existing.id;
      } else {
        const { data: created, error } = await db.from("live_sessions").insert({ host_id: userData.user.id, title, category, status: "live" }).select("id").single();
        if (error) throw error;
        sessionId = created.id;
      }
      canPublish = true;
    } else if (action === "join" || action === "end") {
      if (!sessionId) throw new Error("Hiányzó LIVE-azonosító.");
      const { data: session, error } = await db.from("live_sessions").select("id,host_id,status").eq("id", sessionId).maybeSingle();
      if (error || !session) throw new Error("Az élő adás nem található.");
      if (action === "end") {
        if (session.host_id !== userData.user.id) return new Response(JSON.stringify({ error: "Csak a közvetítő zárhatja le az adást." }), { status: 403, headers: cors });
        const { error: endError } = await db.from("live_sessions").update({ status: "ended", ended_at: new Date().toISOString(), current_viewers: 0 }).eq("id", sessionId);
        if (endError) throw endError;
        return new Response(JSON.stringify({ ended: true }), { headers: cors });
      }
      if (session.status !== "live") throw new Error("Ez az élő adás már véget ért.");
      canPublish = session.host_id === userData.user.id;
    } else {
      throw new Error("Ismeretlen művelet.");
    }

    const roomName = "vorqyne-" + sessionId;
    const token = await signToken(livekitKey, livekitSecret, userData.user.id, roomName, canPublish);
    return new Response(JSON.stringify({ token, serverUrl: livekitUrl, roomName, sessionId, canPublish }), { headers: cors });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Szerverhiba." }), { status: 400, headers: cors });
  }
});
