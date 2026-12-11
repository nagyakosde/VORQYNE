-- Tighten the LIVE ranking view and trigger-only helper functions.
-- The ranking remains public for active sessions, but now honours caller RLS.
alter view public.live_top_ranking set (security_invoker = true);

-- These functions are invoked by database triggers, not by the Data API.
revoke all on function public.bump_live_activity_from_chat() from public, anon, authenticated;
revoke all on function public.bump_live_gifts_total() from public, anon, authenticated;
revoke all on function public.protect_vorqyne_profile_role() from public, anon, authenticated;
