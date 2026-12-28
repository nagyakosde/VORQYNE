-- VORQI shadow — TERVEZET, NEM FUTTATVA. Aktiválás csak Ákos jóváhagyásával,
-- élő séma ellenőrzése és második fiókos RLS teszt után.
begin;
create table if not exists public.vorqi_shadow_config (
  id int primary key check (id = 1),
  mode text not null default 'off' check (mode in ('off','shadow')),
  strictness text not null default 'lenient' check (strictness in ('lenient','balanced','strict')),
  shadow_only boolean not null default true check (shadow_only),
  auto_sanction boolean not null default false check (not auto_sanction),
  auto_permanent_ban boolean not null default false check (not auto_permanent_ban),
  auto_code_deploy boolean not null default false check (not auto_code_deploy),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.vorqi_shadow_config(id) values (1) on conflict (id) do nothing;
create table if not exists public.vorqi_shadow_cases (
  id uuid primary key default gen_random_uuid(),
  content_type text not null, content_id text, author_id uuid references public.profiles(id) on delete set null,
  category text, severity int not null default 0, suggestion text, action_taken text not null default 'none' check (action_taken='none'),
  strictness text not null default 'lenient', created_at timestamptz not null default now()
);
create table if not exists public.vorqi_change_proposals (
  id uuid primary key default gen_random_uuid(),
  title text not null, detail text not null default '', kind text not null default 'improvement',
  status text not null default 'pending_owner_and_veyra',
  owner_approved_at timestamptz, veyra_reviewed_at timestamptz, tests_passed boolean not null default false,
  created_at timestamptz not null default now(),
  -- Kemény szabály: élesíthető állapot csak Ákos + Veyra + zöld teszt együtt.
  check (status <> 'approved_for_deploy' or (owner_approved_at is not null and veyra_reviewed_at is not null and tests_passed))
);
alter table public.vorqi_shadow_config enable row level security;
alter table public.vorqi_shadow_cases enable row level security;
alter table public.vorqi_change_proposals enable row level security;
-- Nincs kliens-policy: felhasználó semmit nem lát, csak service role / OWNER RPC.
revoke all on public.vorqi_shadow_config, public.vorqi_shadow_cases, public.vorqi_change_proposals from anon, authenticated;
commit;
