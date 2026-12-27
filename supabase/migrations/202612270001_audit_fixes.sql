-- VORQYNE auditjavítások (2026-12-27). ELŐKÉSZÍTVE, éles aktiválás csak
-- Ákos külön jóváhagyásával.
-- 1) VORQYNE COIN (keretekre, játékból és szerencsekerékből szerezhető)
--    teljes szétválasztása a pénzes COIN-tól.
-- 2) send_gift: csak aktív LIVE, ×1/×3/×5, tiltott küldő/fogadó kizárva.
-- 3) Korcsoport: önbevallással 16-17 -> 18+ nem írható át (Kai kell).
-- 4) Keretárak Ákos előírása szerint: Jégkristály Korona 2500, Lángörvény 5000.

update public.frame_catalog set price = 5000 where id = 'prem1';
update public.frame_catalog set price = 2500 where id = 'prem2';

create or replace function public.buy_frame(p_frame_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_price bigint; v_balance bigint;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select price into v_price from public.frame_catalog where id=p_frame_id and active=true;
  if v_price is null then raise exception 'Frame unavailable' using errcode='22023'; end if;
  insert into public.vorqyne_coin_wallets(user_id,balance) values(v_user,0) on conflict(user_id) do nothing;
  select balance into v_balance from public.vorqyne_coin_wallets where user_id=v_user for update;
  if exists(select 1 from public.user_frames where user_id=v_user and frame_id=p_frame_id) then
    return jsonb_build_object('owned',true,'already_owned',true,'balance',v_balance,'unlimited',false);
  end if;
  if v_balance < v_price then
    raise exception 'Insufficient VORQYNE COIN balance' using errcode='22003';
  end if;
  if v_price > 0 then
    update public.vorqyne_coin_wallets set balance=balance-v_price,updated_at=now() where user_id=v_user;
    v_balance := v_balance - v_price;
    insert into public.vorqyne_coin_transactions(user_id,delta,balance_after,transaction_type,description)
      values(v_user,-v_price,v_balance,'frame_purchase','Profilkép keret vásárlása: '||p_frame_id);
  end if;
  insert into public.user_frames(user_id,frame_id,source) values(v_user,p_frame_id,'purchase');
  return jsonb_build_object('owned',true,'already_owned',false,'balance',v_balance,'unlimited',false);
end;
$$;

create or replace function public.spin_wheel()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_last timestamptz; v_roll double precision;
  v_amount bigint := 0; v_frame text := null; v_type text; v_balance bigint;
  v_next timestamptz;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  insert into public.wheel_state(user_id) values(v_user) on conflict(user_id) do nothing;
  insert into public.vorqyne_coin_wallets(user_id,balance) values(v_user,0) on conflict(user_id) do nothing;
  select last_spin_at into v_last from public.wheel_state where user_id=v_user for update;
  if v_last is not null and v_last + interval '24 hours' > now() then
    raise exception 'Wheel cooldown active' using errcode='22023',
      detail = (v_last + interval '24 hours')::text;
  end if;
  select balance into v_balance from public.vorqyne_coin_wallets where user_id=v_user for update;
  v_roll := random();
  if v_roll < 0.45 then v_amount := 1; v_type := 'coin';
  elsif v_roll < 0.70 then v_amount := 3; v_type := 'coin';
  elsif v_roll < 0.85 then v_amount := 5; v_type := 'coin';
  elsif v_roll < 0.97 then v_frame := 'mid1'; v_type := 'frame';
  else v_frame := 'prem1'; v_type := 'frame'; end if;

  if v_frame is not null and exists(
    select 1 from public.user_frames where user_id=v_user and frame_id=v_frame
  ) then
    v_type := 'duplicate_frame_coin'; v_amount := 5;
  elsif v_frame is not null then
    insert into public.user_frames(user_id,frame_id,source) values(v_user,v_frame,'wheel');
  end if;

  if v_amount > 0 then
    update public.vorqyne_coin_wallets set balance=balance+v_amount,updated_at=now() where user_id=v_user;
    v_balance := v_balance + v_amount;
    insert into public.vorqyne_coin_transactions(user_id,delta,balance_after,transaction_type,description)
      values(v_user,v_amount,v_balance,'wheel_prize','Szerencsekerék nyeremény');
  end if;
  update public.wheel_state set last_spin_at=now() where user_id=v_user returning last_spin_at + interval '24 hours' into v_next;
  insert into public.wheel_spins(user_id,prize_type,prize_amount,frame_id)
    values(v_user,v_type,v_amount,v_frame);
  return jsonb_build_object('prize_type',v_type,'amount',v_amount,'frame_id',v_frame,
    'next_spin_at',v_next,'balance',v_balance,'unlimited',false);
end;
$$;

revoke all on function public.buy_frame(text) from public;
revoke all on function public.spin_wheel() from public;
grant execute on function public.buy_frame(text) to authenticated;
grant execute on function public.spin_wheel() to authenticated;

-- send_gift: ajándék csak LIVE adásban, tiltásellenőrzéssel.
create or replace function public.send_gift(
  p_receiver_id uuid,
  p_gift_id text,
  p_quantity integer default 1,
  p_post_id uuid default null,
  p_live_session_id uuid default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender uuid := auth.uid();
  v_cost bigint; v_total bigint; v_event uuid;
  v_balance bigint; v_live_host uuid; v_unlimited boolean := false;
begin
  if v_sender is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_receiver_id is null or p_receiver_id = v_sender then
    raise exception 'Invalid receiver' using errcode = '22023';
  end if;
  if p_quantity is null or p_quantity not in (1, 3, 5) then
    raise exception 'Invalid quantity' using errcode = '22023';
  end if;
  if p_live_session_id is null then
    raise exception 'Gifts can only be sent during LIVE' using errcode = '22023';
  end if;
  if exists (select 1 from public.profiles
             where id in (v_sender, p_receiver_id)
               and banned_until is not null and banned_until > now()) then
    raise exception 'Banned user cannot send or receive gifts' using errcode = '42501';
  end if;

  select coin_cost into v_cost from public.gifts
   where id = p_gift_id and active = true;
  if v_cost is null then
    raise exception 'Gift unavailable' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_receiver_id) then
    raise exception 'Receiver not found' using errcode = '23503';
  end if;

  select host_id into v_live_host from public.live_sessions
   where id = p_live_session_id and status = 'live' for update;
  if v_live_host is null then
    raise exception 'LIVE session is not active' using errcode = '22023';
  end if;
  if v_live_host <> p_receiver_id then
    raise exception 'LIVE gift receiver must be the session host' using errcode = '22023';
  end if;

  v_total := v_cost * p_quantity;
  insert into public.coin_wallets(user_id, balance) values (v_sender, 0)
    on conflict (user_id) do nothing;
  insert into public.coin_wallets(user_id, balance) values (p_receiver_id, 0)
    on conflict (user_id) do nothing;
  perform 1 from public.coin_wallets
   where user_id in (v_sender, p_receiver_id) order by user_id for update;
  select balance, unlimited into v_balance, v_unlimited
    from public.coin_wallets where user_id = v_sender;
  if not coalesce(v_unlimited, false) and v_balance < v_total then
    raise exception 'Insufficient COIN balance' using errcode = '22003';
  end if;
  if not coalesce(v_unlimited, false) then
    update public.coin_wallets set balance = balance - v_total, updated_at = now()
     where user_id = v_sender;
  end if;
  update public.coin_wallets set balance = balance + v_total, updated_at = now()
   where user_id = p_receiver_id;

  insert into public.gift_events(sender_id, receiver_id, gift_id, quantity, coins_total, post_id, live_session_id)
  values (v_sender, p_receiver_id, p_gift_id, p_quantity, v_total, null, p_live_session_id)
  returning id into v_event;

  insert into public.coin_transactions(user_id, delta, transaction_type, reference_id, description)
  values (v_sender, -v_total, 'gift_sent', v_event, 'Ajándék küldése'),
         (p_receiver_id, v_total, 'gift_received', v_event, 'Ajándék fogadása');

  insert into public.notifications(recipient_id, actor_id, notification_type, entity_id, message)
  values (p_receiver_id, v_sender, 'gift', v_event, 'Új ajándékot kaptál');

  return v_event;
end;
$$;

revoke all on function public.send_gift(uuid, text, integer, uuid, uuid) from public;
grant execute on function public.send_gift(uuid, text, integer, uuid, uuid) to authenticated;

-- Korcsoport: önbevallással kiskorú nem válthat 18+-ra.
create or replace function public.declare_age_band(p_birthdate date)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_age int := extract(year from age(current_date, p_birthdate))::int;
  v_band text; v_existing text;
begin
  if auth.uid() is null then raise exception 'Bejelentkezés szükséges'; end if;
  if p_birthdate > current_date or v_age > 120 then raise exception 'Érvénytelen születési dátum'; end if;
  v_band := case when v_age < 13 then 'under_13' when v_age < 16 then '13_15'
                 when v_age < 18 then '16_17' else '18_plus' end;
  if v_band in ('under_13','13_15') then
    raise exception 'A VORQYNE általános használata 16 éves kortól érhető el';
  end if;
  select age_band into v_existing from public.age_assurance where user_id = auth.uid();
  if v_existing = '16_17' and v_band = '18_plus' then
    raise exception 'A 18+ korcsoport önbevallással nem állítható be, ellenőrzés szükséges';
  end if;
  insert into public.age_assurance (user_id, age_band, method, updated_at)
  values (auth.uid(), v_band, 'self_declared', now())
  on conflict (user_id) do update
    set age_band = excluded.age_band, method = 'self_declared', updated_at = now();
  if v_band = '16_17' then
    update public.profiles set is_private = true where id = auth.uid();
  end if;
  return v_band;
end $$;
revoke all on function public.declare_age_band(date) from public, anon;
grant execute on function public.declare_age_band(date) to authenticated;

revoke all on function public.queue_moderation_email(uuid, uuid, text, text)
  from public, anon, authenticated;
