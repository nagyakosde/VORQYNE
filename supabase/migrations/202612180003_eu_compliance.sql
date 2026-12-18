-- VORQYNE EU compliance & user protection (PREPARED ONLY - do not run without Ákos approval)
-- Data minimization: age is stored as a band, never a full date of birth.
begin;

create table if not exists public.user_wellbeing_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  screen_time_limit_min int not null default 0 check (screen_time_limit_min in (0,30,60,90,120)),
  reminder_interval_min int not null default 60 check (reminder_interval_min in (0,30,60,90)),
  night_rest_enabled boolean not null default false,
  night_rest_start_hour int not null default 22 check (night_rest_start_hour between 0 and 23),
  night_rest_end_hour int not null default 7 check (night_rest_end_hour between 0 and 23),
  autoplay boolean not null default true,
  personalized_recommendations boolean not null default true,
  monthly_spending_limit_eur numeric(10,2) not null default 0 check (monthly_spending_limit_eur >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.age_assurance (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  age_band text not null check (age_band in ('under_13','13_15','16_17','18_plus','unknown')),
  method text not null default 'self_declared' check (method in ('self_declared','parental_consent','verified_provider')),
  parental_consent_at timestamptz,
  verified_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  purpose text not null,
  granted boolean not null,
  policy_version text not null,
  created_at timestamptz not null default now()
);
create index if not exists consent_records_user_idx on public.consent_records(user_id, created_at desc);

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid,
  target_user_id uuid references public.profiles(id) on delete set null,
  content_type text,
  content_id text,
  action text not null check (action in ('none','warn','mute','remove_content','restrict_live','suspend','ban')),
  reason text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.moderation_appeals (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references public.moderation_actions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  statement text not null check (char_length(statement) between 1 and 2000),
  status text not null default 'open' check (status in ('open','accepted','rejected')),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.data_rights_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('export','delete','rectify','restrict','object')),
  status text not null default 'open' check (status in ('open','in_progress','completed','rejected')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table public.user_wellbeing_settings enable row level security;
alter table public.age_assurance enable row level security;
alter table public.consent_records enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.moderation_appeals enable row level security;
alter table public.data_rights_requests enable row level security;

create policy wellbeing_own on public.user_wellbeing_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy age_assurance_own_read on public.age_assurance
  for select using (auth.uid() = user_id);
create policy consent_own on public.consent_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy appeals_own on public.moderation_appeals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy data_rights_own on public.data_rights_requests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- moderation_actions: no client policy (owner/service role only) by design.

-- Server-side spending guard: minors and limit breaches are rejected here,
-- never trusted from the client. Call before any real COIN purchase credit.
create or replace function public.check_spending_limit(p_user_id uuid, p_amount_eur numeric)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_band text;
  v_limit numeric;
  v_spent numeric;
begin
  select age_band into v_band from public.age_assurance where user_id = p_user_id;
  if v_band is null or v_band <> '18_plus' then
    return false; -- no unrestricted real-money purchase without adult assurance
  end if;
  select monthly_spending_limit_eur into v_limit
    from public.user_wellbeing_settings where user_id = p_user_id;
  if coalesce(v_limit, 0) <= 0 then return true; end if;
  select coalesce(sum(amount_minor), 0) / 100.0 into v_spent
    from public.payment_transactions
   where user_id = p_user_id and status = 'succeeded'
     and created_at >= date_trunc('month', now());
  return v_spent + p_amount_eur <= v_limit;
end $$;
revoke all on function public.check_spending_limit(uuid, numeric) from public, anon, authenticated;

commit;
