-- VORQI backend additív migráció — ELŐKÉSZÍTVE, NEM FUTTATVA.
-- Élő ellenőrzés 2026-12-30: public sémában 52 tábla + 1 nézet, RLS mind az
-- 52 táblán, 78 policy; vorqi_* és veyra_bridge_* tábla az élő listában NEM
-- szerepelt. Ezért ez a fájl csak ÚJ objektumokat hoz létre (additív),
-- meglévő táblát/oszlopot/policy-t nem módosít és nem töröl.
-- Shadow mód: csak javaslat/napló; automatikus tiltás, kódélesítés,
-- tudásbázis-emelés és OWNER-jogadás NINCS.
-- OWNER kizárólag szerveroldali profiles.role='owner' alapján.
-- Futtatás csak Ákos külön jóváhagyásával, előtte 00_precheck.sql.

begin;

-- 1) Backend állapot (shadow alapból BE, kikapcsolni kliens nem tudja)
create table if not exists public.vorqi_backend_state (
  id boolean primary key default true check (id),
  shadow_mode boolean not null default true,
  version integer not null default 1 check (version >= 1),
  updated_at timestamptz not null default now()
);
insert into public.vorqi_backend_state (id, shadow_mode) values (true, true)
on conflict (id) do nothing;

-- 2) Közös tudásbázis (csak jóváhagyott, tiszta összefoglaló kerülhet ide,
--    élesítés külön kapuval; ez a migráció nem tölt bele semmit)
create table if not exists public.vorqi_shared_kb (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (char_length(topic) between 1 and 200),
  content text not null check (char_length(content) between 1 and 20000),
  language text not null default 'hu',
  source_proposal_id uuid,
  created_at timestamptz not null default now()
);

-- 3) OWNER memória / beállítás (titok nem tárolható benne kliensből)
create table if not exists public.vorqi_owner_memory (
  id uuid primary key default gen_random_uuid(),
  key text unique not null check (char_length(key) between 1 and 200),
  value text not null check (char_length(value) <= 20000),
  strictness_level integer not null default 50 check (strictness_level between 0 and 100),
  updated_at timestamptz not null default now()
);

-- 4) Karantén (gyűjtött, még nem ellenőrzött tartalom; kivonat OWNER-only)
create table if not exists public.vorqi_quarantine (
  id uuid primary key default gen_random_uuid(),
  source_url text not null check (source_url ~ '^https://'),
  network_type text not null check (network_type in ('wifi','mobile')),
  raw_excerpt text not null check (char_length(raw_excerpt) <= 20000),
  bytes_downloaded integer not null default 0 check (bytes_downloaded >= 0),
  injection_risk boolean not null default false,
  status text not null default 'quarantined'
    check (status in ('quarantined','rejected','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days')
);

-- 5) Javaslatok (moderáció / fejlesztés / tudás; csak javaslat, nem végrehajtás)
create table if not exists public.vorqi_proposals (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('moderation','ban_suggestion','dev_change','knowledge')),
  title text not null check (char_length(title) between 1 and 300),
  body text not null check (char_length(body) between 1 and 50000),
  source_url text check (source_url is null or source_url ~ '^https://'),
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','promoted')),
  owner_note text check (owner_note is null or char_length(owner_note) <= 2000),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- 6) Jóváhagyási rekordok (kliens boolean nem számít)
create table if not exists public.vorqi_approvals (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.vorqi_proposals(id) on delete cascade,
  approver text not null check (approver in ('owner','veyra')),
  decision text not null check (decision in ('approved','rejected')),
  actor_id uuid references public.profiles(id) on delete set null,
  test_evidence text check (test_evidence is null or char_length(test_evidence) <= 2000),
  created_at timestamptz not null default now(),
  unique (proposal_id, approver)
);

-- 7) Append-only auditnapló
create table if not exists public.vorqi_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  action text not null,
  proposal_id uuid references public.vorqi_proposals(id) on delete set null,
  detail text check (detail is null or char_length(detail) <= 2000),
  created_at timestamptz not null default now()
);
create or replace function public.vorqi_audit_append_only()
returns trigger language plpgsql as $$
begin raise exception 'vorqi_audit_log append-only'; end $$;
drop trigger if exists vorqi_audit_no_update on public.vorqi_audit_log;
create trigger vorqi_audit_no_update before update or delete
  on public.vorqi_audit_log for each row
  execute function public.vorqi_audit_append_only();

-- 8) Shadow konfiguráció és esetek (automatikus szankció szerkezetileg tiltva)
create table if not exists public.vorqi_shadow_config (
  id integer primary key check (id = 1),
  mode text not null default 'off' check (mode in ('off','shadow')),
  strictness text not null default 'lenient'
    check (strictness in ('lenient','balanced','strict')),
  shadow_only boolean not null default true check (shadow_only),
  auto_sanction boolean not null default false check (not auto_sanction),
  auto_permanent_ban boolean not null default false check (not auto_permanent_ban),
  auto_code_deploy boolean not null default false check (not auto_code_deploy),
  version integer not null default 1 check (version >= 1),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.vorqi_shadow_config (id) values (1) on conflict (id) do nothing;

create table if not exists public.vorqi_shadow_cases (
  id uuid primary key default gen_random_uuid(),
  content_type text not null,
  content_id text,
  author_id uuid references public.profiles(id) on delete set null,
  category text,
  severity integer not null default 0 check (severity between 0 and 100),
  suggestion text check (suggestion is null or char_length(suggestion) <= 2000),
  action_taken text not null default 'none' check (action_taken = 'none'),
  strictness text not null default 'lenient',
  created_at timestamptz not null default now()
);

create table if not exists public.vorqi_change_proposals (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 300),
  detail text not null default '' check (char_length(detail) <= 20000),
  kind text not null default 'improvement',
  status text not null default 'pending_owner_and_veyra',
  owner_approved_at timestamptz,
  veyra_reviewed_at timestamptz,
  tests_passed boolean not null default false,
  created_at timestamptz not null default now(),
  check (status <> 'approved_for_deploy'
    or (owner_approved_at is not null and veyra_reviewed_at is not null and tests_passed))
);

-- 9) Idempotencia (dupla döntés/kapcsolás elleni védelem, Gemini-specifikáció)
create table if not exists public.vorqi_idempotency_keys (
  idempotency_key text primary key check (char_length(idempotency_key) between 8 and 200),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  result jsonb,
  created_at timestamptz not null default now()
);

-- 10) Veyra híd (a kliens lib/vorqiVeyraBridge.js pontosan ezeket használja;
--     decided_by 'veyra' is szerepel, mert a kliens így olvassa vissza)
create table if not exists public.veyra_bridge_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  direction text not null check (direction in ('akos_to_veyra','veyra_to_akos')),
  body text not null check (char_length(body) between 1 and 4000),
  status text not null default 'pending'
    check (status in ('pending','seen','answered','archived')),
  created_at timestamptz not null default now()
);
create table if not exists public.veyra_bridge_approvals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  proposal_title text not null check (char_length(proposal_title) between 1 and 300),
  decision text not null
    check (decision in ('approved','rejected','veyra_prechecked_low_risk','critical_needs_akos')),
  risk text not null default 'unknown',
  reason text not null default '' check (char_length(reason) <= 4000),
  decided_by text not null check (decided_by in ('akos','veyra','veyra_duty')),
  created_at timestamptz not null default now()
);
create table if not exists public.veyra_bridge_status (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  vorqi_mode text not null default 'off',
  strictness text not null default 'lenient',
  pending_count integer not null default 0 check (pending_count >= 0),
  quarantined_count integer not null default 0 check (quarantined_count >= 0),
  last_event text not null default '' check (char_length(last_event) <= 1000),
  updated_at timestamptz not null default now()
);

-- Indexek a gyakori lekérdezésekhez
create index if not exists vorqi_proposals_status_idx
  on public.vorqi_proposals (status, created_at desc);
create index if not exists vorqi_audit_created_idx
  on public.vorqi_audit_log (created_at desc);
create index if not exists veyra_bridge_messages_owner_idx
  on public.veyra_bridge_messages (owner_id, created_at);
create index if not exists veyra_bridge_approvals_owner_idx
  on public.veyra_bridge_approvals (owner_id, decided_by, created_at desc);

-- RLS minden új táblán
alter table public.vorqi_backend_state enable row level security;
alter table public.vorqi_shared_kb enable row level security;
alter table public.vorqi_owner_memory enable row level security;
alter table public.vorqi_quarantine enable row level security;
alter table public.vorqi_proposals enable row level security;
alter table public.vorqi_approvals enable row level security;
alter table public.vorqi_audit_log enable row level security;
alter table public.vorqi_shadow_config enable row level security;
alter table public.vorqi_shadow_cases enable row level security;
alter table public.vorqi_change_proposals enable row level security;
alter table public.vorqi_idempotency_keys enable row level security;
alter table public.veyra_bridge_messages enable row level security;
alter table public.veyra_bridge_approvals enable row level security;
alter table public.veyra_bridge_status enable row level security;

-- Alapból semmi kliensjog; alább csak a szükséges olvasás/híd-írás.
revoke all on public.vorqi_backend_state, public.vorqi_shared_kb,
  public.vorqi_owner_memory, public.vorqi_quarantine, public.vorqi_proposals,
  public.vorqi_approvals, public.vorqi_audit_log, public.vorqi_shadow_config,
  public.vorqi_shadow_cases, public.vorqi_change_proposals,
  public.vorqi_idempotency_keys, public.veyra_bridge_messages,
  public.veyra_bridge_approvals, public.veyra_bridge_status
  from anon, authenticated;

-- Közös tudás: bejelentkezett felhasználó csak olvashat.
grant select on public.vorqi_shared_kb to authenticated;
drop policy if exists vorqi_shared_kb_read on public.vorqi_shared_kb;
create policy vorqi_shared_kb_read on public.vorqi_shared_kb
  for select to authenticated using (true);

-- OWNER-only olvasás a belső VORQI táblákon (írás csak RPC/service role).
grant select on public.vorqi_backend_state, public.vorqi_owner_memory,
  public.vorqi_quarantine, public.vorqi_proposals, public.vorqi_approvals,
  public.vorqi_audit_log, public.vorqi_shadow_config, public.vorqi_shadow_cases,
  public.vorqi_change_proposals to authenticated;

drop policy if exists vorqi_state_owner_read on public.vorqi_backend_state;
create policy vorqi_state_owner_read on public.vorqi_backend_state
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_owner_memory_owner_read on public.vorqi_owner_memory;
create policy vorqi_owner_memory_owner_read on public.vorqi_owner_memory
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_quarantine_owner_read on public.vorqi_quarantine;
create policy vorqi_quarantine_owner_read on public.vorqi_quarantine
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_proposals_owner_read on public.vorqi_proposals;
create policy vorqi_proposals_owner_read on public.vorqi_proposals
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_approvals_owner_read on public.vorqi_approvals;
create policy vorqi_approvals_owner_read on public.vorqi_approvals
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_audit_owner_read on public.vorqi_audit_log;
create policy vorqi_audit_owner_read on public.vorqi_audit_log
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_shadow_config_owner_read on public.vorqi_shadow_config;
create policy vorqi_shadow_config_owner_read on public.vorqi_shadow_config
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_shadow_cases_owner_read on public.vorqi_shadow_cases;
create policy vorqi_shadow_cases_owner_read on public.vorqi_shadow_cases
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists vorqi_change_proposals_owner_read on public.vorqi_change_proposals;
create policy vorqi_change_proposals_owner_read on public.vorqi_change_proposals
  for select to authenticated
  using (exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner'));

-- Híd: csak saját OWNER sorok olvashatók/írhatók kliensből.
grant select, insert, update on public.veyra_bridge_messages,
  public.veyra_bridge_approvals, public.veyra_bridge_status to authenticated;

drop policy if exists veyra_bridge_messages_owner on public.veyra_bridge_messages;
create policy veyra_bridge_messages_owner on public.veyra_bridge_messages
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'owner'))
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists veyra_bridge_approvals_owner on public.veyra_bridge_approvals;
create policy veyra_bridge_approvals_owner on public.veyra_bridge_approvals
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'owner'))
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'owner'));
drop policy if exists veyra_bridge_status_owner on public.veyra_bridge_status;
create policy veyra_bridge_status_owner on public.veyra_bridge_status
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'owner'))
  with check (owner_id = auth.uid() and exists (select 1 from public.profiles p
         where p.id = auth.uid() and p.role = 'owner'));

-- Szerverfüggvények: javaslat benyújtás/döntés csak OWNER-nek, shadow naplóval.
create or replace function public.vorqi_require_owner()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'owner') then
    raise exception 'owner_only';
  end if;
end $$;

create or replace function public.vorqi_submit_proposal(
  p_type text, p_title text, p_body text, p_source_url text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform public.vorqi_require_owner();
  insert into public.vorqi_proposals (type, title, body, source_url, created_by)
  values (p_type, p_title, p_body, p_source_url, auth.uid()) returning id into v_id;
  insert into public.vorqi_audit_log (actor_id, actor_role, action, proposal_id, detail)
  values (auth.uid(), 'owner', 'proposal_submitted_shadow', v_id, p_type);
  return v_id;
end $$;

create or replace function public.vorqi_decide_proposal(
  p_proposal_id uuid, p_decision text, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  perform public.vorqi_require_owner();
  if p_decision not in ('approved','rejected') then raise exception 'bad_decision'; end if;
  select status into v_status from public.vorqi_proposals
   where id = p_proposal_id for update;
  if v_status is null then raise exception 'proposal_not_found'; end if;
  if v_status <> 'pending' then raise exception 'proposal_already_decided'; end if;
  insert into public.vorqi_approvals (proposal_id, approver, decision, actor_id)
  values (p_proposal_id, 'owner', p_decision, auth.uid())
  on conflict (proposal_id, approver) do nothing;
  update public.vorqi_proposals
     set status = p_decision, owner_note = p_note, decided_at = now()
   where id = p_proposal_id;
  insert into public.vorqi_audit_log (actor_id, actor_role, action, proposal_id, detail)
  values (auth.uid(), 'owner', 'proposal_' || p_decision || '_shadow', p_proposal_id, p_note);
  return p_decision;
end $$;

-- Élesítés shadow módban mindig blokkolva + naplózva; nem-shadow módban is
-- csak owner + veyra jóváhagyási rekord és teszt-bizonyíték együtt.
create or replace function public.vorqi_promote_proposal(
  p_proposal_id uuid, p_test_evidence text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_shadow boolean; v_ok boolean;
begin
  perform public.vorqi_require_owner();
  select shadow_mode into v_shadow from public.vorqi_backend_state where id = true;
  if coalesce(v_shadow, true) then
    insert into public.vorqi_audit_log (actor_id, actor_role, action, proposal_id, detail)
    values (auth.uid(), 'owner', 'promote_blocked_shadow', p_proposal_id, p_test_evidence);
    return false;
  end if;
  select exists (select 1 from public.vorqi_approvals a
                  where a.proposal_id = p_proposal_id and a.approver = 'owner'
                    and a.decision = 'approved')
     and exists (select 1 from public.vorqi_approvals a
                  where a.proposal_id = p_proposal_id and a.approver = 'veyra'
                    and a.decision = 'approved'
                    and coalesce(a.test_evidence, '') <> '')
     and coalesce(p_test_evidence, '') <> ''
    into v_ok;
  if not v_ok then
    insert into public.vorqi_audit_log (actor_id, actor_role, action, proposal_id, detail)
    values (auth.uid(), 'owner', 'promote_blocked_missing_approval',
            p_proposal_id, p_test_evidence);
    return false;
  end if;
  insert into public.vorqi_shared_kb (topic, content, source_proposal_id)
  select title, body, id from public.vorqi_proposals
   where id = p_proposal_id and type = 'knowledge' and status = 'approved';
  update public.vorqi_proposals set status = 'promoted' where id = p_proposal_id;
  insert into public.vorqi_audit_log (actor_id, actor_role, action, proposal_id, detail)
  values (auth.uid(), 'owner', 'proposal_promoted', p_proposal_id, p_test_evidence);
  return true;
end $$;

revoke all on function public.vorqi_require_owner() from public;
revoke all on function public.vorqi_submit_proposal(text,text,text,text) from public;
revoke all on function public.vorqi_decide_proposal(uuid,text,text) from public;
revoke all on function public.vorqi_promote_proposal(uuid,text) from public;
grant execute on function public.vorqi_submit_proposal(text,text,text,text) to authenticated;
grant execute on function public.vorqi_decide_proposal(uuid,text,text) to authenticated;
grant execute on function public.vorqi_promote_proposal(uuid,text) to authenticated;

commit;
