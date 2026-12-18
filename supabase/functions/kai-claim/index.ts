// Kai by k-ID claim exchange — BACKEND ONLY.
// The secret key (kgs_test_/kgs_live_) is read from the Edge Function
// secret KAI_SECRET_KEY and must never be sent to or bundled in the app.
// Until the secret is configured in Supabase, this returns 501 honestly
// and registration keeps using the declaration fallback.
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const secret = Deno.env.get('KAI_SECRET_KEY') ?? '';
  if (!secret.startsWith('kgs_')) {
    return Response.json(
      { configured: false, error: 'KAI_SECRET_KEY nincs beállítva a szerveren.' },
      { status: 501 },
    );
  }
  let claimToken = '';
  try {
    const body = await req.json();
    claimToken = typeof body?.claimToken === 'string' ? body.claimToken : '';
  } catch {}
  if (!claimToken) return Response.json({ error: 'claimToken szükséges.' }, { status: 400 });
  const base = secret.startsWith('kgs_live_')
    ? 'https://kai-api.k-id.com/fapi/v1'
    : 'https://kai-api.test.k-id.com/fapi/v1';
  const res = await fetch(`${base}/claim`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
    body: JSON.stringify({ claimToken }),
  });
  const data = await res.json().catch(() => ({}));
  return Response.json({ configured: true, status: res.status, data }, { status: res.ok ? 200 : 502 });
});
