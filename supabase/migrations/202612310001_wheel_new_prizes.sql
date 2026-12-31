-- VORQYNE szerencsekerék: új nyereménytípusok és csökkentett nagyértékű esélyek.
-- Ákos által jóváhagyva 2026-12-31-én. Összes esély = 100%:
--   1 COIN 40% · 2 COIN (sima COIN mezők) 20% · 3 COIN 15% · 5 COIN 8% ·
--   "?" meglepetés 7% (véletlen: 10 COIN vagy +1 ingyen pörgetés) ·
--   Modern keret (mid1) 6% · Mystery keret 2,5% (véletlen keret Lángörvény nélkül,
--   duplikátumnál 5 COIN) · Prémium keret (prem1) 1,5%.
-- A meglepetés és a Mystery-keret sorsolása szerveroldalon történik, a kliens csak megjelenít.
-- ELŐKÉSZÍTVE, ÉLESÍTÉS KÜLÖN JÓVÁHAGYÁSSAL: ezt a migrációt az élő adatbázisba
-- csak külön, kifejezett lépésben szabad lefuttatni.

-- Új prize_type értékek engedélyezése a wheel_spins naplóban.
alter table public.wheel_spins drop constraint if exists wheel_spins_prize_type_check;
alter table public.wheel_spins add constraint wheel_spins_prize_type_check
  check (prize_type in ('coin','frame','duplicate_frame_coin','mystery_frame','surprise'));

create or replace function public.spin_wheel()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_last timestamptz; v_roll double precision;
  v_amount bigint := 0; v_frame text := null; v_type text; v_balance bigint;
  v_next timestamptz;
  v_segment text; v_surprise_kind text := null; v_free_spin boolean := false;
  v_mystery_pool text[] := array['basic1','basic2','mid1','mid2','adv1','adv2','prem2'];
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
  if v_roll < 0.40 then v_amount := 1; v_type := 'coin'; v_segment := 'coin1';
  elsif v_roll < 0.60 then v_amount := 2; v_type := 'coin'; v_segment := 'coin2';
  elsif v_roll < 0.75 then v_amount := 3; v_type := 'coin'; v_segment := 'coin3';
  elsif v_roll < 0.83 then v_amount := 5; v_type := 'coin'; v_segment := 'coin5';
  elsif v_roll < 0.90 then
    v_type := 'surprise'; v_segment := 'surprise';
    if random() < 0.5 then
      v_surprise_kind := 'coin10'; v_amount := 10;
    else
      v_surprise_kind := 'free_spin'; v_amount := 0; v_free_spin := true;
    end if;
  elsif v_roll < 0.96 then v_frame := 'mid1'; v_type := 'frame'; v_segment := 'modern';
  elsif v_roll < 0.985 then
    -- Mystery keret: véletlen keret a készletből, Lángörvény (prem1) nélkül.
    v_frame := v_mystery_pool[1 + floor(random() * array_length(v_mystery_pool,1))::int];
    v_type := 'mystery_frame'; v_segment := 'mystery';
  else v_frame := 'prem1'; v_type := 'frame'; v_segment := 'premium'; end if;

  if v_frame is not null and exists(
    select 1 from public.user_frames where user_id=v_user and frame_id=v_frame
  ) then
    -- Duplikált keret (Modern, Prémium és Mystery sorsolásnál is): 5 COIN jár helyette.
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
  if v_free_spin then
    -- Ingyen pörgetés: a 24 órás várakozás nem indul újra, azonnal pörgethet megint.
    v_next := now();
  else
    update public.wheel_state set last_spin_at=now() where user_id=v_user returning last_spin_at + interval '24 hours' into v_next;
  end if;
  insert into public.wheel_spins(user_id,prize_type,prize_amount,frame_id)
    values(v_user,v_type,v_amount,v_frame);
  return jsonb_build_object('prize_type',v_type,'amount',v_amount,'frame_id',v_frame,
    'segment',v_segment,'surprise_kind',v_surprise_kind,
    'next_spin_at',v_next,'balance',v_balance,'unlimited',false);
end;
$$;

revoke all on function public.spin_wheel() from public;
grant execute on function public.spin_wheel() to authenticated;
