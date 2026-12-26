-- OWNER vezérlés felületeken belül (Ákos, 2026-12-26).
-- Tiltás/törlés az EGÉSZ alkalmazásra vonatkozik: backendben érvényes
-- minden felhasználóra, nem helyi elrejtés az owner készülékén.
-- Éles futtatás csak Ákos külön engedélyével.

alter table public.profiles add column if not exists role text not null default 'member';
alter table public.profiles add column if not exists banned_until timestamptz;
alter table public.profiles add column if not exists ban_reason text;
alter table public.profiles add column if not exists live_banned_until timestamptz;
alter table public.profiles add column if not exists live_ban_reason text;
alter table public.gifts add column if not exists rarity text not null default 'basic';
alter table public.gifts add column if not exists asset_url text;

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id),
  target_user_id uuid references public.profiles(id),
  action text not null check (action in ('delete_post','delete_gift','update_gift_price','create_gift','ban_user','stop_live','ban_live')),
  entity_id text,
  reason text,
  banned_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.moderation_email_outbox (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null references public.moderation_actions(id) on delete cascade,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  attempts integer not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.moderation_actions enable row level security;
alter table public.moderation_email_outbox enable row level security;
-- Nincs kliens policy: csak SECURITY DEFINER RPC és service-role Edge Function fér hozzá.

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner');
$$;
create or replace function public.is_not_banned(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.profiles
    where id = p_user and banned_until is not null and banned_until > now()
  );
$$;
create or replace function public.require_owner()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_owner() then
    raise exception 'Csak az OWNER végezheti el ezt a műveletet.' using errcode = '42501';
  end if;
end $$;

create or replace function public.queue_moderation_email(p_action uuid, p_target uuid, p_subject text, p_body text)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  select email into v_email from auth.users where id = p_target;
  if v_email is not null then
    insert into public.moderation_email_outbox(action_id,to_email,subject,body)
    values (p_action, v_email, p_subject, p_body);
  end if;
end $$;

-- Ajándékbolt: árazás, törlés (mindenkinél eltűnik), feltöltés.
create or replace function public.owner_update_gift_price(p_gift_id text, p_coin_cost bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_owner();
  if p_coin_cost is null or p_coin_cost <= 0 then raise exception 'Az árnak pozitívnak kell lennie.'; end if;
  update public.gifts set coin_cost = p_coin_cost where id = p_gift_id;
  if not found then raise exception 'Az ajándék nem található.'; end if;
  insert into public.moderation_actions(actor_id,action,entity_id,reason)
  values (auth.uid(),'update_gift_price',p_gift_id,p_coin_cost::text);
end $$;

create or replace function public.owner_delete_gift(p_gift_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_owner();
  update public.gifts set active = false where id = p_gift_id;
  if not found then raise exception 'Az ajándék nem található.'; end if;
  insert into public.moderation_actions(actor_id,action,entity_id)
  values (auth.uid(),'delete_gift',p_gift_id);
end $$;

create or replace function public.owner_create_gift(p_name text, p_coin_cost bigint, p_rarity text, p_asset_url text)
returns text language plpgsql security definer set search_path = public as $$
declare v_id text;
begin
  perform public.require_owner();
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'Adj nevet az ajándéknak.'; end if;
  if p_coin_cost is null or p_coin_cost <= 0 then raise exception 'Az árnak pozitívnak kell lennie.'; end if;
  if coalesce(p_rarity,'basic') not in ('basic','premium','epic','legendary') then raise exception 'Ismeretlen kategória.'; end if;
  v_id := 'custom-' || substr(md5(random()::text || clock_timestamp()::text), 1, 16);
  insert into public.gifts(id,name,emoji,coin_cost,rarity,asset_url,active,sort_order)
  values (v_id, trim(p_name), '🎁', p_coin_cost, coalesce(p_rarity,'basic'), p_asset_url, true, 0);
  insert into public.moderation_actions(actor_id,action,entity_id,reason)
  values (auth.uid(),'create_gift',v_id,trim(p_name));
  return v_id;
end $$;

-- Videó törlése mindenkinél: removed státusz, olvasási policy lent kizárja.
create or replace function public.owner_delete_post(p_post_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_author uuid;
begin
  perform public.require_owner();
  select user_id into v_author from public.posts where id = p_post_id;
  if v_author is null then raise exception 'A videó nem található.'; end if;
  update public.posts set status = 'removed' where id = p_post_id;
  insert into public.moderation_actions(actor_id,target_user_id,action,entity_id)
  values (auth.uid(),v_author,'delete_post',p_post_id::text);
end $$;

-- Felhasználó tiltása órában megadva; null = végleges. E-mail outboxba kerül.
create or replace function public.owner_ban_user(p_target_user_id uuid, p_hours integer, p_reason text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_until timestamptz; v_action uuid;
begin
  perform public.require_owner();
  if p_target_user_id = auth.uid() then raise exception 'Saját magadat nem tilthatod.'; end if;
  if exists (select 1 from public.profiles where id = p_target_user_id and role = 'owner') then
    raise exception 'OWNER fiók nem tiltható.';
  end if;
  v_until := case when p_hours is null then 'infinity'::timestamptz
                  else now() + make_interval(hours => greatest(1, p_hours)) end;
  update public.profiles set banned_until = v_until, ban_reason = nullif(trim(coalesce(p_reason,'')),'')
  where id = p_target_user_id;
  if not found then raise exception 'A felhasználó nem található.'; end if;
  update public.live_sessions set status = 'ended', ended_at = now(), current_viewers = 0
  where host_id = p_target_user_id and status = 'live';
  insert into public.moderation_actions(actor_id,target_user_id,action,reason,banned_until)
  values (auth.uid(),p_target_user_id,'ban_user',p_reason,v_until) returning id into v_action;
  perform public.queue_moderation_email(v_action, p_target_user_id,
    'VORQYNE fiók tiltása',
    'Szia! VORQYNE fiókodat az OWNER ' ||
    case when p_hours is null then 'véglegesen' else p_hours::text || ' órára' end ||
    ' tiltotta.' || case when coalesce(trim(p_reason),'') <> '' then E'\nOk: ' || trim(p_reason) else '' end ||
    case when p_hours is not null then E'\nA tiltás lejárta: ' || to_char(v_until,'YYYY-MM-DD HH24:MI') || '. Lejárat után automatikusan feloldódik.' else '' end);
  return jsonb_build_object('action_id', v_action, 'banned_until', v_until);
end $$;

create or replace function public.owner_stop_live(p_session_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_host uuid;
begin
  perform public.require_owner();
  select host_id into v_host from public.live_sessions where id = p_session_id;
  if v_host is null then raise exception 'Az élő adás nem található.'; end if;
  update public.live_sessions set status = 'ended', ended_at = now(), current_viewers = 0
  where id = p_session_id;
  insert into public.moderation_actions(actor_id,target_user_id,action,entity_id)
  values (auth.uid(),v_host,'stop_live',p_session_id::text);
end $$;

create or replace function public.owner_ban_live(p_target_user_id uuid, p_hours integer, p_reason text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_until timestamptz; v_action uuid;
begin
  perform public.require_owner();
  if p_target_user_id = auth.uid() then raise exception 'Saját magadat nem tilthatod.'; end if;
  v_until := case when p_hours is null then 'infinity'::timestamptz
                  else now() + make_interval(hours => greatest(1, p_hours)) end;
  update public.profiles set live_banned_until = v_until, live_ban_reason = nullif(trim(coalesce(p_reason,'')),'')
  where id = p_target_user_id;
  if not found then raise exception 'A felhasználó nem található.'; end if;
  update public.live_sessions set status = 'ended', ended_at = now(), current_viewers = 0
  where host_id = p_target_user_id and status = 'live';
  insert into public.moderation_actions(actor_id,target_user_id,action,reason,banned_until)
  values (auth.uid(),p_target_user_id,'ban_live',p_reason,v_until) returning id into v_action;
  perform public.queue_moderation_email(v_action, p_target_user_id,
    'VORQYNE LIVE tiltása',
    'Szia! LIVE indítási jogodat az OWNER ' ||
    case when p_hours is null then 'véglegesen' else p_hours::text || ' órára' end ||
    ' tiltotta.' || case when coalesce(trim(p_reason),'') <> '' then E'\nOk: ' || trim(p_reason) else '' end ||
    case when p_hours is not null then E'\nA tiltás lejárta: ' || to_char(v_until,'YYYY-MM-DD HH24:MI') || '. Lejárat után automatikusan feloldódik.' else '' end);
  return jsonb_build_object('action_id', v_action, 'banned_until', v_until);
end $$;

revoke all on function public.owner_update_gift_price(text,bigint) from public;
revoke all on function public.owner_delete_gift(text) from public;
revoke all on function public.owner_create_gift(text,bigint,text,text) from public;
revoke all on function public.owner_delete_post(uuid) from public;
revoke all on function public.owner_ban_user(uuid,integer,text) from public;
revoke all on function public.owner_stop_live(uuid) from public;
revoke all on function public.owner_ban_live(uuid,integer,text) from public;
grant execute on function public.owner_update_gift_price(text,bigint) to authenticated;
grant execute on function public.owner_delete_gift(text) to authenticated;
grant execute on function public.owner_create_gift(text,bigint,text,text) to authenticated;
grant execute on function public.owner_delete_post(uuid) to authenticated;
grant execute on function public.owner_ban_user(uuid,integer,text) to authenticated;
grant execute on function public.owner_stop_live(uuid) to authenticated;
grant execute on function public.owner_ban_live(uuid,integer,text) to authenticated;

-- Globális érvényesítés olvasásra: removed videó senkinek, tiltott szerző
-- tartalma senkinek (kivéve maga az OWNER ellenőrzésre).
drop policy if exists "Public posts or own posts readable" on public.posts;
create policy "Public posts or own posts readable" on public.posts for select to anon,authenticated
using (
  status <> 'removed'
  and (
    public.is_owner()
    or (
      public.is_not_banned(user_id)
      and (
        auth.uid() = user_id
        or (status = 'published' and visibility = 'public')
        or (status = 'published' and visibility = 'followers' and exists (
          select 1 from public.follows f
          where f.follower_id = auth.uid() and f.following_id = posts.user_id))
      )
    )
  )
);
-- Tiltott felhasználó nem írhat sehova az appban.
drop policy if exists "Own posts insert" on public.posts;
create policy "Own posts insert" on public.posts for insert to authenticated
with check (auth.uid() = user_id and public.is_not_banned(auth.uid()));
drop policy if exists "Own posts update" on public.posts;
create policy "Own posts update" on public.posts for update to authenticated
using (auth.uid() = user_id and public.is_not_banned(auth.uid()))
with check (auth.uid() = user_id and public.is_not_banned(auth.uid()));
drop policy if exists "Comment as self" on public.comments;
create policy "Comment as self" on public.comments for insert to authenticated
with check (auth.uid() = user_id and public.is_not_banned(auth.uid()));
drop policy if exists "Authenticated users can chat" on public.live_chat_messages;
create policy "Authenticated users can chat" on public.live_chat_messages for insert to authenticated
with check (
  auth.uid() = user_id and public.is_not_banned(auth.uid())
  and exists (select 1 from public.live_sessions s where s.id = live_session_id and s.status = 'live')
);
-- LIVE indítás tiltott/élő-tiltott felhasználónak szerveroldalon sem megy.
drop policy if exists "Host can create live session" on public.live_sessions;
create policy "Host can create live session" on public.live_sessions for insert to authenticated
with check (
  auth.uid() = host_id and public.is_not_banned(auth.uid())
  and not exists (select 1 from public.profiles p where p.id = auth.uid()
                  and p.live_banned_until is not null and p.live_banned_until > now())
);
drop policy if exists "Public can view live sessions" on public.live_sessions;
create policy "Public can view live sessions" on public.live_sessions for select to anon,authenticated
using (
  public.is_owner()
  or (status = 'live' and public.is_not_banned(host_id)
      and not exists (select 1 from public.profiles p where p.id = host_id
                      and p.live_banned_until is not null and p.live_banned_until > now()))
  or auth.uid() = host_id
);
