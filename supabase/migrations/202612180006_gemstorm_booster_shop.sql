-- GEMSTORM BOOSTER SHOP: winner earns VORQYNE COIN (online payout already
-- server-side in 202612180002), spend it on boosters. No monetary value.
-- PREPARED ONLY. Do not run without Ákos explicit approval.
create table if not exists public.gemstorm_booster_inventory (
  user_id uuid not null references public.profiles(id) on delete cascade,
  booster_id text not null check (booster_id in ('hammer','shuffle','storm','extra_move','extra_time')),
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, booster_id)
);
alter table public.gemstorm_booster_inventory enable row level security;
drop policy if exists "Read own booster inventory" on public.gemstorm_booster_inventory;
create policy "Read own booster inventory" on public.gemstorm_booster_inventory
  for select using (auth.uid() = user_id);
grant select on public.gemstorm_booster_inventory to authenticated;

alter table public.vorqyne_coin_transactions
  drop constraint if exists vorqyne_coin_transactions_transaction_type_check;
alter table public.vorqyne_coin_transactions
  add constraint vorqyne_coin_transactions_transaction_type_check
  check (transaction_type in
    ('starter_grant','frame_purchase','wheel_prize','game_stake_escrow',
     'game_payout','game_refund','adjustment','booster_purchase'));

create or replace function public.gemstorm_buy_booster(p_booster text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_price bigint;
  v_balance bigint;
  v_qty integer;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  v_price := case p_booster
    when 'hammer' then 5 when 'shuffle' then 5 when 'extra_time' then 6
    when 'extra_move' then 8 when 'storm' then 10 else null end;
  if v_price is null then raise exception 'Unknown booster'; end if;
  perform public.vc_ensure_wallet(v_user);
  select balance into v_balance from public.vorqyne_coin_wallets
    where user_id = v_user for update;
  if v_balance < v_price then raise exception 'Insufficient VORQYNE COIN balance'; end if;
  update public.vorqyne_coin_wallets
    set balance = balance - v_price, updated_at = now()
    where user_id = v_user returning balance into v_balance;
  insert into public.vorqyne_coin_transactions
    (user_id, delta, balance_after, transaction_type, description)
    values (v_user, -v_price, v_balance, 'booster_purchase', 'GEMSTORM booster: ' || p_booster);
  insert into public.gemstorm_booster_inventory(user_id, booster_id, quantity)
    values (v_user, p_booster, 1)
    on conflict (user_id, booster_id)
    do update set quantity = public.gemstorm_booster_inventory.quantity + 1, updated_at = now()
    returning quantity into v_qty;
  return jsonb_build_object('balance', v_balance, 'booster', p_booster, 'quantity', v_qty, 'price', v_price);
end $$;
grant execute on function public.gemstorm_buy_booster(text) to authenticated;
