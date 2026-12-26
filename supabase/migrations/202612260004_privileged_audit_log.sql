-- Másodpercre pontos jogosultsági napló (Ákos, 2026-12-26).
-- Meglévő moderation_actions táblát adatvesztés nélkül egészíti ki:
-- élesben hiányzott az actor_id, ezért az árazás hibát dobott.
-- Éles futtatás csak Ákos külön engedélyével.

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  created_at timestamptz not null default clock_timestamp()
);
create table if not exists public.moderation_email_outbox (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default clock_timestamp()
);

alter table public.moderation_actions add column if not exists complaint_id uuid;
alter table public.moderation_actions add column if not exists actor_id uuid references public.profiles(id) on delete set null;
alter table public.moderation_actions add column if not exists actor_role text;
alter table public.moderation_actions add column if not exists actor_username text;
alter table public.moderation_actions add column if not exists target_user_id uuid references public.profiles(id) on delete set null;
alter table public.moderation_actions add column if not exists target_username text;
alter table public.moderation_actions add column if not exists content_type text;
alter table public.moderation_actions add column if not exists content_id text;
alter table public.moderation_actions add column if not exists entity_type text;
alter table public.moderation_actions add column if not exists entity_id text;
alter table public.moderation_actions add column if not exists reason text;
alter table public.moderation_actions add column if not exists duration_hours integer;
alter table public.moderation_actions add column if not exists banned_until timestamptz;
alter table public.moderation_actions add column if not exists old_value jsonb;
alter table public.moderation_actions add column if not exists new_value jsonb;
alter table public.moderation_actions add column if not exists result text not null default 'sikeres';
alter table public.moderation_actions add column if not exists created_at timestamptz not null default clock_timestamp();

alter table public.moderation_email_outbox add column if not exists action_id uuid references public.moderation_actions(id) on delete cascade;
alter table public.moderation_email_outbox add column if not exists to_email text;
alter table public.moderation_email_outbox add column if not exists subject text;
alter table public.moderation_email_outbox add column if not exists body text;
alter table public.moderation_email_outbox add column if not exists status text not null default 'pending';
alter table public.moderation_email_outbox add column if not exists attempts integer not null default 0;
alter table public.moderation_email_outbox add column if not exists last_error text;
alter table public.moderation_email_outbox add column if not exists sent_at timestamptz;
alter table public.moderation_email_outbox add column if not exists created_at timestamptz not null default clock_timestamp();

do $$
declare c record;
begin
  -- Régi, szűk action-ellenőrzés és kötelező reason feloldása adatvesztés nélkül.
  for c in select conname from pg_constraint
           where conrelid='public.moderation_actions'::regclass and contype='c'
             and pg_get_constraintdef(oid) ilike '%action%'
  loop execute format('alter table public.moderation_actions drop constraint %I', c.conname); end loop;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='moderation_actions' and column_name='reason') then
    alter table public.moderation_actions alter column reason drop not null;
  end if;
end $$;
alter table public.moderation_actions drop constraint if exists moderation_actions_action_check_v2;
alter table public.moderation_actions add constraint moderation_actions_action_check_v2 check (action in (
  'none','warn','mute','remove_content','restrict_live','suspend','ban',
  'delete_post','delete_gift','update_gift_price','create_gift','rename_gift',
  'ban_user','unban_user','stop_live','ban_live','unban_live'
));
create index if not exists moderation_actions_actor_created_idx on public.moderation_actions(actor_id, created_at desc);
create index if not exists moderation_actions_created_idx on public.moderation_actions(created_at desc);
create index if not exists moderation_actions_target_idx on public.moderation_actions(target_user_id, created_at desc);

alter table public.moderation_actions enable row level security;
alter table public.moderation_email_outbox enable row level security;
revoke insert, update, delete on public.moderation_actions from anon, authenticated;
revoke all on public.moderation_email_outbox from anon, authenticated;
drop policy if exists privileged_audit_read on public.moderation_actions;
create policy privileged_audit_read on public.moderation_actions for select to authenticated
using (
  exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='owner')
  or (actor_id=auth.uid() and exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='moderator'))
);

create or replace function public.prevent_audit_change()
returns trigger language plpgsql set search_path=public as $$
begin raise exception 'A jogosultsági napló nem módosítható és nem törölhető.'; end $$;
drop trigger if exists moderation_actions_immutable on public.moderation_actions;
create trigger moderation_actions_immutable before update or delete on public.moderation_actions
for each row execute function public.prevent_audit_change();

create or replace function public.current_privileged_role()
returns text language sql stable security definer set search_path=public as $$
  select role from public.profiles where id=auth.uid() and role in ('owner','moderator');
$$;
create or replace function public.require_privileged(p_roles text[])
returns text language plpgsql security definer set search_path=public as $$
declare v_role text;
begin
  select role into v_role from public.profiles where id=auth.uid();
  if auth.uid() is null or v_role is null or not (v_role = any(p_roles)) then
    raise exception 'Ehhez nincs jogosultságod.' using errcode='42501';
  end if;
  return v_role;
end $$;
create or replace function public.require_owner()
returns void language plpgsql security definer set search_path=public as $$
begin perform public.require_privileged(array['owner']); end $$;

create or replace function public.log_privileged_action(
  p_action text, p_target uuid, p_entity_type text, p_entity_id text,
  p_reason text, p_duration_hours integer, p_banned_until timestamptz,
  p_old jsonb, p_new jsonb
) returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_role text; v_actor_name text; v_target_name text;
begin
  select role, coalesce(display_name,username) into v_role,v_actor_name from public.profiles where id=auth.uid();
  if p_target is not null then select coalesce(display_name,username) into v_target_name from public.profiles where id=p_target; end if;
  insert into public.moderation_actions(
    actor_id,actor_role,actor_username,target_user_id,target_username,
    content_type,content_id,entity_type,entity_id,action,reason,
    duration_hours,banned_until,old_value,new_value,result,created_at)
  values (
    auth.uid(),v_role,v_actor_name,p_target,v_target_name,
    p_entity_type,p_entity_id,p_entity_type,p_entity_id,p_action,
    nullif(trim(coalesce(p_reason,'')),''),p_duration_hours,p_banned_until,
    p_old,p_new,'sikeres',clock_timestamp())
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.log_privileged_action(text,uuid,text,text,text,integer,timestamptz,jsonb,jsonb) from public,anon,authenticated;
revoke all on function public.require_privileged(text[]) from public,anon,authenticated;

create or replace function public.queue_moderation_email(p_action uuid,p_target uuid,p_subject text,p_body text)
returns void language plpgsql security definer set search_path=public as $$
declare v_email text;
begin
  select email into v_email from auth.users where id=p_target;
  if v_email is not null then
    insert into public.moderation_email_outbox(action_id,to_email,subject,body) values(p_action,v_email,p_subject,p_body);
  end if;
end $$;

create or replace function public.owner_update_gift_price(p_gift_id text,p_coin_cost bigint)
returns void language plpgsql security definer set search_path=public as $$
declare v_old bigint; v_name text;
begin
  perform public.require_privileged(array['owner']);
  if p_coin_cost is null or p_coin_cost<=0 then raise exception 'Az árnak pozitívnak kell lennie.'; end if;
  select coin_cost,name into v_old,v_name from public.gifts where id=p_gift_id;
  if not found then raise exception 'Az ajándék nem található.'; end if;
  update public.gifts set coin_cost=p_coin_cost where id=p_gift_id;
  perform public.log_privileged_action('update_gift_price',null,'gift',p_gift_id,
    'OWNER árazás módosítása: '||coalesce(v_name,p_gift_id),null,null,
    jsonb_build_object('name',v_name,'coin_cost',v_old),jsonb_build_object('name',v_name,'coin_cost',p_coin_cost));
end $$;

create or replace function public.owner_rename_gift(p_gift_id text,p_name text,p_reason text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_old text; v_new text:=trim(coalesce(p_name,''));
begin
  perform public.require_privileged(array['owner']);
  if char_length(v_new)<2 then raise exception 'Adj meg legalább 2 karakteres nevet.'; end if;
  select name into v_old from public.gifts where id=p_gift_id;
  if not found then raise exception 'Az ajándék nem található.'; end if;
  update public.gifts set name=v_new where id=p_gift_id;
  perform public.log_privileged_action('rename_gift',null,'gift',p_gift_id,
    coalesce(nullif(trim(coalesce(p_reason,'')),''),'OWNER ajándéknév átírása'),null,null,
    jsonb_build_object('name',v_old),jsonb_build_object('name',v_new));
end $$;

create or replace function public.owner_delete_gift(p_gift_id text)
returns void language plpgsql security definer set search_path=public as $$
declare v_name text; v_price bigint;
begin
  perform public.require_privileged(array['owner']);
  select name,coin_cost into v_name,v_price from public.gifts where id=p_gift_id;
  if not found then raise exception 'Az ajándék nem található.'; end if;
  update public.gifts set active=false where id=p_gift_id;
  perform public.log_privileged_action('delete_gift',null,'gift',p_gift_id,
    'OWNER ajándék törlése mindenkinél',null,null,
    jsonb_build_object('name',v_name,'coin_cost',v_price,'active',true),
    jsonb_build_object('name',v_name,'coin_cost',v_price,'active',false));
end $$;

create or replace function public.owner_create_gift(p_name text,p_coin_cost bigint,p_rarity text,p_asset_url text)
returns text language plpgsql security definer set search_path=public as $$
declare v_id text;
begin
  perform public.require_privileged(array['owner']);
  if char_length(trim(coalesce(p_name,'')))<2 then raise exception 'Adj nevet az ajándéknak.'; end if;
  if p_coin_cost is null or p_coin_cost<=0 then raise exception 'Az árnak pozitívnak kell lennie.'; end if;
  if coalesce(p_rarity,'basic') not in ('basic','premium','epic','legendary') then raise exception 'Ismeretlen kategória.'; end if;
  v_id:='custom-'||substr(md5(random()::text||clock_timestamp()::text),1,16);
  insert into public.gifts(id,name,emoji,coin_cost,rarity,asset_url,active,sort_order)
  values(v_id,trim(p_name),'🎁',p_coin_cost,coalesce(p_rarity,'basic'),p_asset_url,true,0);
  perform public.log_privileged_action('create_gift',null,'gift',v_id,
    'OWNER ajándék feltöltése',null,null,null,
    jsonb_build_object('name',trim(p_name),'coin_cost',p_coin_cost,'rarity',coalesce(p_rarity,'basic'),'asset_url',p_asset_url));
  return v_id;
end $$;

create or replace function public.owner_delete_post(p_post_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_author uuid; v_old jsonb;
begin
  perform public.require_privileged(array['owner','moderator']);
  select user_id,jsonb_build_object('status',status,'caption',caption,'visibility',visibility)
    into v_author,v_old from public.posts where id=p_post_id;
  if v_author is null then raise exception 'A videó nem található.'; end if;
  update public.posts set status='removed' where id=p_post_id;
  perform public.log_privileged_action('delete_post',v_author,'post',p_post_id::text,
    'Jogosult videótörlés mindenkinél',null,null,v_old,
    jsonb_build_object('status','removed'));
end $$;

create or replace function public.owner_ban_user(p_target_user_id uuid,p_hours integer,p_reason text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_role text; v_target_role text; v_until timestamptz; v_action uuid; v_old timestamptz;
begin
  v_role:=public.require_privileged(array['owner','moderator']);
  if p_target_user_id=auth.uid() then raise exception 'Saját magadat nem tilthatod.'; end if;
  select role,banned_until into v_target_role,v_old from public.profiles where id=p_target_user_id;
  if not found then raise exception 'A felhasználó nem található.'; end if;
  if v_target_role='owner' or (v_role='moderator' and v_target_role='moderator') then
    raise exception 'Ez a fiók nem tiltható a jogosultságoddal.';
  end if;
  v_until:=case when p_hours is null then 'infinity'::timestamptz else now()+make_interval(hours=>greatest(1,p_hours)) end;
  update public.profiles set banned_until=v_until,ban_reason=nullif(trim(coalesce(p_reason,'')),'') where id=p_target_user_id;
  update public.live_sessions set status='ended',ended_at=now(),current_viewers=0 where host_id=p_target_user_id and status='live';
  v_action:=public.log_privileged_action('ban_user',p_target_user_id,'user',p_target_user_id::text,
    p_reason,p_hours,v_until,jsonb_build_object('banned_until',v_old),
    jsonb_build_object('banned_until',v_until,'permanent',p_hours is null));
  perform public.queue_moderation_email(v_action,p_target_user_id,'VORQYNE fiók tiltása',
    'Szia! VORQYNE fiókodat '||case when p_hours is null then 'véglegesen' else p_hours::text||' órára' end||' tiltottuk.'||
    case when coalesce(trim(p_reason),'')<>'' then E'\nOk: '||trim(p_reason) else '' end);
  return jsonb_build_object('action_id',v_action,'banned_until',v_until);
end $$;

create or replace function public.owner_unban_user(p_target_user_id uuid,p_reason text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_old timestamptz;
begin
  perform public.require_privileged(array['owner','moderator']);
  select banned_until into v_old from public.profiles where id=p_target_user_id;
  if not found then raise exception 'A felhasználó nem található.'; end if;
  update public.profiles set banned_until=null,ban_reason=null where id=p_target_user_id;
  perform public.log_privileged_action('unban_user',p_target_user_id,'user',p_target_user_id::text,
    coalesce(nullif(trim(coalesce(p_reason,'')),''),'Tiltás feloldása'),null,null,
    jsonb_build_object('banned_until',v_old),jsonb_build_object('banned_until',null));
end $$;

create or replace function public.owner_stop_live(p_session_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare v_host uuid; v_title text;
begin
  perform public.require_privileged(array['owner']);
  select host_id,title into v_host,v_title from public.live_sessions where id=p_session_id;
  if v_host is null then raise exception 'Az élő adás nem található.'; end if;
  update public.live_sessions set status='ended',ended_at=now(),current_viewers=0 where id=p_session_id;
  perform public.log_privileged_action('stop_live',v_host,'live_session',p_session_id::text,
    'OWNER LIVE leállítása: '||coalesce(v_title,''),null,null,
    jsonb_build_object('status','live','title',v_title),jsonb_build_object('status','ended','title',v_title));
end $$;

create or replace function public.owner_ban_live(p_target_user_id uuid,p_hours integer,p_reason text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_until timestamptz; v_action uuid; v_old timestamptz;
begin
  perform public.require_privileged(array['owner']);
  if p_target_user_id=auth.uid() then raise exception 'Saját magadat nem tilthatod.'; end if;
  select live_banned_until into v_old from public.profiles where id=p_target_user_id;
  if not found then raise exception 'A felhasználó nem található.'; end if;
  v_until:=case when p_hours is null then 'infinity'::timestamptz else now()+make_interval(hours=>greatest(1,p_hours)) end;
  update public.profiles set live_banned_until=v_until,live_ban_reason=nullif(trim(coalesce(p_reason,'')),'') where id=p_target_user_id;
  update public.live_sessions set status='ended',ended_at=now(),current_viewers=0 where host_id=p_target_user_id and status='live';
  v_action:=public.log_privileged_action('ban_live',p_target_user_id,'user',p_target_user_id::text,
    p_reason,p_hours,v_until,jsonb_build_object('live_banned_until',v_old),
    jsonb_build_object('live_banned_until',v_until,'permanent',p_hours is null));
  perform public.queue_moderation_email(v_action,p_target_user_id,'VORQYNE LIVE tiltása',
    'Szia! LIVE indítási jogodat '||case when p_hours is null then 'véglegesen' else p_hours::text||' órára' end||' tiltottuk.'||
    case when coalesce(trim(p_reason),'')<>'' then E'\nOk: '||trim(p_reason) else '' end);
  return jsonb_build_object('action_id',v_action,'banned_until',v_until);
end $$;

create or replace function public.owner_unban_live(p_target_user_id uuid,p_reason text default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_old timestamptz;
begin
  perform public.require_privileged(array['owner']);
  select live_banned_until into v_old from public.profiles where id=p_target_user_id;
  if not found then raise exception 'A felhasználó nem található.'; end if;
  update public.profiles set live_banned_until=null,live_ban_reason=null where id=p_target_user_id;
  perform public.log_privileged_action('unban_live',p_target_user_id,'user',p_target_user_id::text,
    coalesce(nullif(trim(coalesce(p_reason,'')),''),'LIVE tiltás feloldása'),null,null,
    jsonb_build_object('live_banned_until',v_old),jsonb_build_object('live_banned_until',null));
end $$;

create or replace function public.get_privileged_audit_log(p_from timestamptz default null,p_to timestamptz default null,p_actor uuid default null)
returns setof public.moderation_actions language plpgsql stable security definer set search_path=public as $$
declare v_role text;
begin
  v_role:=public.require_privileged(array['owner','moderator']);
  return query select a.* from public.moderation_actions a
   where (p_from is null or a.created_at>=p_from)
     and (p_to is null or a.created_at<=p_to)
     and (v_role='moderator' and a.actor_id=auth.uid()
          or v_role='owner' and (p_actor is null or a.actor_id=p_actor))
   order by a.created_at desc limit 1000;
end $$;

revoke all on function public.owner_update_gift_price(text,bigint) from public;
revoke all on function public.owner_rename_gift(text,text,text) from public;
revoke all on function public.owner_delete_gift(text) from public;
revoke all on function public.owner_create_gift(text,bigint,text,text) from public;
revoke all on function public.owner_delete_post(uuid) from public;
revoke all on function public.owner_ban_user(uuid,integer,text) from public;
revoke all on function public.owner_unban_user(uuid,text) from public;
revoke all on function public.owner_stop_live(uuid) from public;
revoke all on function public.owner_ban_live(uuid,integer,text) from public;
revoke all on function public.owner_unban_live(uuid,text) from public;
revoke all on function public.get_privileged_audit_log(timestamptz,timestamptz,uuid) from public;
grant execute on function public.owner_update_gift_price(text,bigint) to authenticated;
grant execute on function public.owner_rename_gift(text,text,text) to authenticated;
grant execute on function public.owner_delete_gift(text) to authenticated;
grant execute on function public.owner_create_gift(text,bigint,text,text) to authenticated;
grant execute on function public.owner_delete_post(uuid) to authenticated;
grant execute on function public.owner_ban_user(uuid,integer,text) to authenticated;
grant execute on function public.owner_unban_user(uuid,text) to authenticated;
grant execute on function public.owner_stop_live(uuid) to authenticated;
grant execute on function public.owner_ban_live(uuid,integer,text) to authenticated;
grant execute on function public.owner_unban_live(uuid,text) to authenticated;
grant execute on function public.get_privileged_audit_log(timestamptz,timestamptz,uuid) to authenticated;
