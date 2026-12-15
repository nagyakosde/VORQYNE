create table if not exists public.live_moderators (
  live_session_id uuid not null references public.live_sessions(id) on delete cascade,
  user_id uuid not null,
  granted_by uuid not null,
  created_at timestamptz not null default now(),
  primary key (live_session_id, user_id)
);
create table if not exists public.live_mutes (
  live_session_id uuid not null references public.live_sessions(id) on delete cascade,
  user_id uuid not null,
  muted_by uuid not null,
  muted_until timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now(),
  primary key (live_session_id, user_id)
);
create table if not exists public.live_bans (
  host_id uuid not null,
  user_id uuid not null,
  ban_level int not null default 1,
  banned_until timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (host_id, user_id)
);
-- Ban escalation: level 1 = 24 hours, level 2 = 7 days, level 3 = 30 days, then doubling months.
create or replace function public.ban_live_user(p_host_id uuid, p_user_id uuid)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare v_level int; v_until timestamptz;
begin
  insert into public.live_bans(host_id,user_id,ban_level,banned_until)
  values (p_host_id,p_user_id,1,now()+interval '24 hours')
  on conflict (host_id,user_id) do update
    set ban_level = public.live_bans.ban_level + 1,
        banned_until = now() + case public.live_bans.ban_level + 1
          when 2 then interval '7 days'
          when 3 then interval '30 days'
          else (interval '30 days' * power(2, public.live_bans.ban_level - 2)) end,
        updated_at = now()
  returning ban_level, banned_until into v_level, v_until;
  return v_until;
end $$;
