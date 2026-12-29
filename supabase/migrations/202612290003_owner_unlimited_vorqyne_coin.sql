-- OWNER végtelen VORQYNE COIN keretek teszteléséhez (2026-12-29).
-- Szerveroldali: csak profiles.role = 'owner' kap unlimited jelölést,
-- kliens nem tudja magának beállítani (tárcára nincs kliens írási jog).
-- A pénzes LIVE COIN-tól külön tárca: vorqyne_coin_wallets.

alter table public.vorqyne_coin_wallets
  add column if not exists unlimited boolean not null default false;

insert into public.vorqyne_coin_wallets (user_id, balance, unlimited)
select id, 999999999, true
from public.profiles
where role = 'owner'
on conflict (user_id) do update
set balance = greatest(public.vorqyne_coin_wallets.balance, excluded.balance),
    unlimited = true,
    updated_at = now();

-- Védőtrigger: unlimited tárca egyenlege levonásnál sem csökken.
create or replace function public.restore_unlimited_vorqyne_coin()
returns trigger
language plpgsql
as $x$
begin
  if old.unlimited and new.balance < old.balance then
    new.balance := old.balance;
  end if;
  return new;
end;
$x$;

drop trigger if exists vorqyne_coin_wallets_restore_unlimited
on public.vorqyne_coin_wallets;

create trigger vorqyne_coin_wallets_restore_unlimited
before update on public.vorqyne_coin_wallets
for each row
execute function public.restore_unlimited_vorqyne_coin();

-- Keretvásárlás: OWNER (unlimited) nem fogy, másnál változatlan levonás.
create or replace function public.buy_frame(p_frame_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_price bigint; v_balance bigint;
  v_unlimited boolean := false;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select price into v_price from public.frame_catalog where id=p_frame_id and active=true;
  if v_price is null then raise exception 'Frame unavailable' using errcode='22023'; end if;
  insert into public.vorqyne_coin_wallets(user_id,balance) values(v_user,0) on conflict(user_id) do nothing;
  select balance, unlimited into v_balance, v_unlimited
    from public.vorqyne_coin_wallets where user_id=v_user for update;
  v_unlimited := coalesce(v_unlimited,false)
    or exists(select 1 from public.profiles where id=v_user and role='owner');
  if exists(select 1 from public.user_frames where user_id=v_user and frame_id=p_frame_id) then
    return jsonb_build_object('owned',true,'already_owned',true,'balance',v_balance,'unlimited',v_unlimited);
  end if;
  if not v_unlimited and v_balance < v_price then
    raise exception 'Insufficient VORQYNE COIN balance' using errcode='22003';
  end if;
  if not v_unlimited and v_price > 0 then
    update public.vorqyne_coin_wallets set balance=balance-v_price,updated_at=now() where user_id=v_user;
    v_balance := v_balance - v_price;
    insert into public.vorqyne_coin_transactions(user_id,delta,balance_after,transaction_type,description)
      values(v_user,-v_price,v_balance,'frame_purchase','Profilkép keret vásárlása: '||p_frame_id);
  end if;
  insert into public.user_frames(user_id,frame_id,source) values(v_user,p_frame_id,'purchase');
  return jsonb_build_object('owned',true,'already_owned',false,'balance',v_balance,'unlimited',v_unlimited);
end;
$$;

revoke all on function public.buy_frame(text) from public;
grant execute on function public.buy_frame(text) to authenticated;

-- Egyenleg-lekérdezés unlimited jelöléssel.
create or replace function public.vorqyne_coin_balance()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); w public.vorqyne_coin_wallets;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  w := public.vc_ensure_wallet(v_user);
  return jsonb_build_object('balance', w.balance, 'escrowed', w.escrowed,
    'unlimited', coalesce(w.unlimited,false), 'monetary_value', false);
end;
$$;

revoke all on function public.vorqyne_coin_balance() from public, anon;
grant execute on function public.vorqyne_coin_balance() to authenticated;
