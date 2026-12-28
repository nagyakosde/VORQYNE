-- VEYRA HÍD TERVEZET — NEM AKTIVÁLT. Aktiválás csak Ákos külön engedélyével.
-- Cél: OWNER üzenet/jóváhagyás/állapot szinkron Veyra fotel és backend között.
-- Secret kliensbe tilos; Veyra oldali feldolgozó csak szerveroldali kulccsal,
-- külön jóváhagyás után kapcsolható. RLS: csak OWNER (profiles.role='owner').

create table if not exists public.veyra_bridge_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  direction text not null check (direction in ('akos_to_veyra','veyra_to_akos')),
  body text not null check (char_length(body) between 1 and 4000),
  status text not null default 'pending' check (status in ('pending','seen','answered','archived')),
  created_at timestamptz not null default now()
);
create table if not exists public.veyra_bridge_approvals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  proposal_title text not null,
  decision text not null check (decision in ('approved','rejected','veyra_prechecked_low_risk','critical_needs_akos')),
  risk text not null default 'unknown',
  reason text not null default '',
  decided_by text not null check (decided_by in ('akos','veyra_duty')),
  created_at timestamptz not null default now()
);
create table if not exists public.veyra_bridge_status (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  vorqi_mode text not null default 'off',
  strictness text not null default 'lenient',
  pending_count int not null default 0,
  quarantined_count int not null default 0,
  last_event text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.veyra_bridge_messages enable row level security;
alter table public.veyra_bridge_approvals enable row level security;
alter table public.veyra_bridge_status enable row level security;
-- Csak saját OWNER sorok; felhasználó semmit nem lát. Szervizkulcs megkerüli RLS-t,
-- ezért az csak szerveroldalon, secretként tartható, kliensbe soha.
drop policy if exists veyra_bridge_messages_owner on public.veyra_bridge_messages;
create policy veyra_bridge_messages_owner on public.veyra_bridge_messages
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'))
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists veyra_bridge_approvals_owner on public.veyra_bridge_approvals;
create policy veyra_bridge_approvals_owner on public.veyra_bridge_approvals
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'))
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists veyra_bridge_status_owner on public.veyra_bridge_status;
create policy veyra_bridge_status_owner on public.veyra_bridge_status
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'))
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));
revoke all on public.veyra_bridge_messages, public.veyra_bridge_approvals, public.veyra_bridge_status from anon;
grant select, insert, update on public.veyra_bridge_messages, public.veyra_bridge_approvals, public.veyra_bridge_status to authenticated;
