-- Attach an unlimited test COIN wallet to the VORQYNE owner account.
-- This is intentionally server-side: the client cannot grant itself COIN.
alter table public.coin_wallets
  add column if not exists unlimited boolean not null default false;

insert into public.coin_wallets (user_id, balance, unlimited)
select id, 999999999, true
from public.profiles
where lower(username) = 'nagyakos' and role = 'owner'
on conflict (user_id) do update
set balance = greatest(public.coin_wallets.balance, excluded.balance),
    unlimited = true,
    updated_at = now();

-- Owner test wallet: unlimited COIN for the VORQYNE owner account.
-- The flag is server-controlled only; clients have no wallet write grant.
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
  v_cost bigint;
  v_total bigint;
  v_event uuid;
  v_balance bigint;
  v_live_host uuid;
  v_unlimited boolean := false;
begin
  if v_sender is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_receiver_id is null or p_receiver_id = v_sender then
    raise exception 'Invalid receiver' using errcode = '22023';
  end if;

  if p_quantity is null or p_quantity not between 1 and 100 then
    raise exception 'Invalid quantity' using errcode = '22023';
  end if;

  select coin_cost
    into v_cost
    from public.gifts
   where id = p_gift_id
     and active = true;

  if v_cost is null then
    raise exception 'Gift unavailable' using errcode = '22023';
  end if;

  if not exists (select 1 from public.profiles where id = p_receiver_id) then
    raise exception 'Receiver not found' using errcode = '23503';
  end if;

  if p_live_session_id is not null then
    select host_id
      into v_live_host
      from public.live_sessions
     where id = p_live_session_id
       and status = 'live'
     for update;

    if v_live_host is null then
      raise exception 'LIVE session is not active' using errcode = '22023';
    end if;

    if v_live_host <> p_receiver_id then
      raise exception 'LIVE gift receiver must be the session host' using errcode = '22023';
    end if;
  end if;

  v_total := v_cost * p_quantity;

  insert into public.coin_wallets(user_id, balance)
  values (v_sender, 0)
  on conflict (user_id) do nothing;

  insert into public.coin_wallets(user_id, balance)
  values (p_receiver_id, 0)
  on conflict (user_id) do nothing;

  perform 1
    from public.coin_wallets
   where user_id in (v_sender, p_receiver_id)
   order by user_id
   for update;

  select balance, unlimited
    into v_balance, v_unlimited
    from public.coin_wallets
   where user_id = v_sender;

  if not coalesce(v_unlimited, false) and v_balance < v_total then
    raise exception 'Insufficient COIN balance' using errcode = '22003';
  end if;

  if not coalesce(v_unlimited, false) then
    update public.coin_wallets
       set balance = balance - v_total,
           updated_at = now()
     where user_id = v_sender;
  end if;

  update public.coin_wallets
     set balance = balance + v_total,
         updated_at = now()
   where user_id = p_receiver_id;

  insert into public.gift_events(
    sender_id, receiver_id, gift_id, quantity, coins_total, post_id, live_session_id
  )
  values (
    v_sender, p_receiver_id, p_gift_id, p_quantity, v_total, p_post_id, p_live_session_id
  )
  returning id into v_event;

  insert into public.coin_transactions(
    user_id, delta, transaction_type, reference_id, description
  )
  values
    (v_sender, -v_total, 'gift_sent', v_event, 'Ajándék küldése'),
    (p_receiver_id, v_total, 'gift_received', v_event, 'Ajándék fogadása');

  insert into public.notifications(
    recipient_id, actor_id, notification_type, entity_id, message
  )
  values (
    p_receiver_id, v_sender, 'gift', v_event, 'Új ajándékot kaptál'
  );

  return v_event;
end;
$$;

revoke all on function public.send_gift(uuid, text, integer, uuid, uuid) from public;
grant execute on function public.send_gift(uuid, text, integer, uuid, uuid) to authenticated;

-- Restore an unlimited wallet after any deduction. This also protects the
-- owner test balance if another server path updates the wallet directly.
create or replace function public.restore_unlimited_coin()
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

drop trigger if exists coin_wallets_restore_unlimited
on public.coin_wallets;

create trigger coin_wallets_restore_unlimited
before update on public.coin_wallets
for each row
execute function public.restore_unlimited_coin();
