-- VORQYNE LIVE chat and discovery ranking foundation.
create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'VORQYNE LIVE',
  category text not null default 'Közösség',
  stream_url text,
  status text not null default 'live' check (status in ('scheduled','live','ended')),
  current_viewers integer not null default 0 check (current_viewers >= 0),
  peak_viewers integer not null default 0 check (peak_viewers >= 0),
  activity_score numeric(14,2) not null default 0 check (activity_score >= 0),
  gift_coins_total bigint not null default 0 check (gift_coins_total >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists live_sessions_top_idx on public.live_sessions(status, current_viewers desc, gift_coins_total desc);
create index if not exists live_sessions_host_idx on public.live_sessions(host_id, started_at desc);

create table if not exists public.live_chat_messages (
  id uuid primary key default gen_random_uuid(),
  live_session_id uuid not null references public.live_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists live_chat_session_idx on public.live_chat_messages(live_session_id, created_at desc);

alter table public.live_sessions enable row level security;
alter table public.live_chat_messages enable row level security;

drop policy if exists "Public can view live sessions" on public.live_sessions;
create policy "Public can view live sessions" on public.live_sessions
for select to anon, authenticated using (status = 'live' or auth.uid() = host_id);
drop policy if exists "Host can create live session" on public.live_sessions;
create policy "Host can create live session" on public.live_sessions
for insert to authenticated with check (auth.uid() = host_id);
drop policy if exists "Host can update live session" on public.live_sessions;
create policy "Host can update live session" on public.live_sessions
for update to authenticated using (auth.uid() = host_id) with check (auth.uid() = host_id);

drop policy if exists "Live chat readable" on public.live_chat_messages;
create policy "Live chat readable" on public.live_chat_messages
for select to anon, authenticated using (
  exists (select 1 from public.live_sessions s where s.id = live_session_id and s.status = 'live')
);
drop policy if exists "Authenticated users can chat" on public.live_chat_messages;
create policy "Authenticated users can chat" on public.live_chat_messages
for insert to authenticated with check (
  auth.uid() = user_id
  and exists (select 1 from public.live_sessions s where s.id = live_session_id and s.status = 'live')
);

grant select on public.live_sessions, public.live_chat_messages to anon, authenticated;
grant insert, update on public.live_sessions to authenticated;
grant insert on public.live_chat_messages to authenticated;

-- Weighted LIVE TOP score: audience 40%, activity 30%, gifts 30%.
-- Each metric is normalized against the current LIVE leader to keep the score
-- comparable and avoid hard-coding currency values into a ranking.
create or replace view public.live_top_ranking as
with maxima as (
  select
    greatest(max(peak_viewers), 1) as max_viewers,
    greatest(max(activity_score), 1) as max_activity,
    greatest(max(gift_coins_total), 1) as max_gifts
  from public.live_sessions where status = 'live'
)
select
  s.id as live_session_id,
  s.host_id,
  s.title,
  s.category,
  s.current_viewers,
  s.peak_viewers,
  s.activity_score,
  s.gift_coins_total,
  round(
    40.0 * s.peak_viewers / m.max_viewers
    + 30.0 * s.activity_score / m.max_activity
    + 30.0 * s.gift_coins_total / m.max_gifts,
    2
  ) as top_score,
  s.started_at
from public.live_sessions s cross join maxima m
where s.status = 'live'
order by top_score desc, s.current_viewers desc, s.started_at asc;

grant select on public.live_top_ranking to anon, authenticated;

-- Enable Realtime delivery for the live chat table.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'live_chat_messages'
  ) then
    alter publication supabase_realtime add table public.live_chat_messages;
  end if;
end $$;

-- Keep the ranking inputs current as users chat and send gifts during LIVE.
create or replace function public.bump_live_activity_from_chat()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  update public.live_sessions
  set activity_score = activity_score + 1
  where id = new.live_session_id and status = 'live';
  return new;
end;
$$;
drop trigger if exists live_chat_activity_score on public.live_chat_messages;
create trigger live_chat_activity_score
after insert on public.live_chat_messages
for each row execute function public.bump_live_activity_from_chat();

create or replace function public.bump_live_gifts_total()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.live_session_id is not null then
    update public.live_sessions
    set gift_coins_total = gift_coins_total + new.coins_total
    where id = new.live_session_id and status = 'live';
  end if;
  return new;
end;
$$;
drop trigger if exists live_gift_total_score on public.gift_events;
create trigger live_gift_total_score
after insert on public.gift_events
for each row execute function public.bump_live_gifts_total();
