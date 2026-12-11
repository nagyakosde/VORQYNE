-- Sending a LIVE heart is an authenticated user action only.
revoke all on function public.send_live_heart(uuid) from public, anon, authenticated;
grant execute on function public.send_live_heart(uuid) to authenticated;
