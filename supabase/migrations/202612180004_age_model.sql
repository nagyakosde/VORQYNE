-- VORQYNE age model (PREPARED ONLY - do not run without Ákos approval)
-- General use 16+, LIVE hosting/gifting + real-money COIN purchase 18+.
-- Only the age band is stored (age_assurance), never the birthdate.
begin;

alter table public.profiles add column if not exists is_private boolean not null default false;

create or replace function public.age_band_of(p_user_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select age_band from public.age_assurance where user_id = p_user_id), 'unknown')
$$;

create or replace function public.declare_age_band(p_birthdate date)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_age int := extract(year from age(current_date, p_birthdate))::int;
  v_band text;
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges'; end if;
  if p_birthdate > current_date or v_age > 120 then raise exception 'Érvénytelen születési dátum'; end if;
  v_band := case when v_age < 13 then 'under_13' when v_age < 16 then '13_15'
                 when v_age < 18 then '16_17' else '18_plus' end;
  if v_band in ('under_13','13_15') then
    raise exception 'A VORQYNE általános használata 16 éves kortól érhető el';
  end if;
  insert into public.age_assurance (user_id, age_band, method, updated_at)
  values (auth.uid(), v_band, 'self_declared', now())
  on conflict (user_id) do update
    set age_band = excluded.age_band, method = 'self_declared', updated_at = now();
  -- Minor protection: 16-17 profile is private by default.
  if v_band = '16_17' then
    update public.profiles set is_private = true where id = auth.uid();
  end if;
  return v_band;
end $$;
revoke all on function public.declare_age_band(date) from public, anon;
grant execute on function public.declare_age_band(date) to authenticated;
revoke all on function public.age_band_of(uuid) from public, anon, authenticated;

-- LIVE hosting 18+: reject live session creation by non-adults server-side.
create or replace function public.guard_live_host_adult()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.age_band_of(new.host_id) <> '18_plus' then
    raise exception 'LIVE indítás csak 18 éves kortól érhető el';
  end if;
  return new;
end $$;
drop trigger if exists live_sessions_adult_guard on public.live_sessions;
create trigger live_sessions_adult_guard before insert on public.live_sessions
  for each row execute function public.guard_live_host_adult();

-- LIVE gifting 18+: reject gift events from non-adult senders server-side.
create or replace function public.guard_gift_sender_adult()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.age_band_of(new.sender_id) <> '18_plus' then
    raise exception 'LIVE-ajándék küldése csak 18 éves kortól érhető el';
  end if;
  return new;
end $$;
drop trigger if exists gift_events_adult_guard on public.gift_events;
create trigger gift_events_adult_guard before insert on public.gift_events
  for each row execute function public.guard_gift_sender_adult();

-- Minor messages: if either side is 16-17, only mutual follows may message.
create or replace function public.guard_minor_direct_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.age_band_of(new.sender_id) = '16_17' or public.age_band_of(new.recipient_id) = '16_17' then
    if not exists (select 1 from public.follows
                    where follower_id = new.sender_id and following_id = new.recipient_id)
       or not exists (select 1 from public.follows
                    where follower_id = new.recipient_id and following_id = new.sender_id) then
      raise exception 'Kiskorú felhasználónak csak kölcsönös követés esetén lehet üzenetet küldeni';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists direct_messages_minor_guard on public.direct_messages;
create trigger direct_messages_minor_guard before insert on public.direct_messages
  for each row execute function public.guard_minor_direct_message();

commit;
