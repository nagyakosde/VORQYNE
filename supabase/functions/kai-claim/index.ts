// Kai by k-ID claim exchange — BACKEND ONLY, secret nélkül őszintén 501.
// Secret: Supabase Edge Function secret KAI_SECRET_KEY (kgs_...), soha kliensbe.
// Bejelentkezett felhasználó claimjét cseréli, és szerveroldalon rögzíti
// az age_assurance sorban (method='kai'), születési dátum tárolása nélkül.
import { createClient } from "npm:@supabase/supabase-js@2";
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('KAI_SECRET_KEY') ?? '';
  if (!secret.startsWith('kgs_')) {
    return Response.json({ configured: false, error: 'KAI_SECRET_KEY nincs beállítva a szerveren.' }, { status: 501 });
  }
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!jwt) return Response.json({ error: 'Bejelentkezés szükséges.' }, { status: 401 });
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: 'Bearer ' + jwt } }, auth: { persistSession: false } });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  if (authError || !userData.user) return Response.json({ error: 'Érvénytelen bejelentkezés.' }, { status: 401 });
  let claimToken = '', sessionId = '', challengeId = '';
  try { const body = await req.json(); claimToken = String(body?.claimToken || ''); sessionId = String(body?.sessionId || ''); challengeId = String(body?.challengeId || ''); } catch {}
  if (!claimToken) return Response.json({ error: 'claimToken szükséges.' }, { status: 400 });
  const base = secret.startsWith('kgs_live_') ? 'https://kai-api.k-id.com/fapi/v1' : 'https://kai-api.test.k-id.com/fapi/v1';
  const res = await fetch(`${base}/claim`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` }, body: JSON.stringify({ claimToken }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return Response.json({ configured: true, status: res.status, data }, { status: 502 });
  const rawBand = String(data?.ageBand || data?.age_band || data?.band || '');
  const band = ['16_17','18_plus'].includes(rawBand) ? rawBand : (data?.isAdult === true || data?.is_adult === true ? '18_plus' : null);
  if (!band) return Response.json({ configured: true, recorded: false, error: 'Kai válaszból korcsoport nem állapítható meg.' }, { status: 422 });
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { error } = await db.from('age_assurance').upsert({
    user_id: userData.user.id, age_band: band, is_adult: band === '18_plus', method: 'kai',
    verified_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    kai_session_id: sessionId || null, kai_challenge_id: challengeId || null,
  }, { onConflict: 'user_id' });
  if (error) return Response.json({ configured: true, recorded: false, error: error.message }, { status: 500 });
  return Response.json({ configured: true, recorded: true, age_band: band });
});
