-- VORQYNE szintrendszer LV1-100 — DRAFT, éles aktiválás csak Ákos jóváhagyásával.
-- XP csak szerver írhat; kliens nem módosíthatja saját szintjét.
create table if not exists public.level_settings (
  id int primary key check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
create table if not exists public.user_levels (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp bigint not null default 0 check (xp >= 0),
  level int not null default 0 check (level between 0 and 100),
  uploads int not null default 0, shares int not null default 0,
  live_count int not null default 0, live_minutes int not null default 0,
  followers_count int not null default 0, likes_count int not null default 0,
  comments_count int not null default 0,
  gifts_sent_count int not null default 0, gifts_sent_value bigint not null default 0,
  gifts_received_count int not null default 0, gifts_received_value bigint not null default 0,
  gift_active_days int not null default 0, gift_streak_days int not null default 0,
  last_gift_day date,
  updated_at timestamptz not null default now()
);
create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null unique,
  kind text not null, xp int not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists user_levels_xp_idx on public.user_levels (xp desc);
alter table public.level_settings enable row level security;
alter table public.user_levels enable row level security;
alter table public.xp_events enable row level security;
-- Olvasás mindenkinek (ranglista), írás csak OWNER-nek (settings) / szervernek (xp).
create policy level_settings_read on public.level_settings for select using (true);
create policy level_settings_owner_write on public.level_settings for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));
create policy user_levels_read on public.user_levels for select using (true);
create policy xp_events_own_read on public.xp_events for select using (auth.uid() = user_id);
-- Nincs kliens insert/update policy user_levels/xp_events táblára: csak service role írhat.
insert into public.level_settings (id, settings) values (1, '{}'::jsonb) on conflict (id) do nothing;
