-- Deliver every successful LIVE gift to all authenticated viewers of that active room.
-- Postgres Changes uses the existing supabase_realtime publication and RLS.
drop policy if exists "Live viewers can read gift events" on public.gift_events;
create policy "Live viewers can read gift events"
on public.gift_events
for select
to authenticated
using (
  live_session_id is not null
  and exists (
    select 1
    from public.live_sessions s
    where s.id = gift_events.live_session_id
      and s.status = 'live'
  )
);

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gift_events'
  ) then
    alter publication supabase_realtime add table public.gift_events;
  end if;
end
$$;

