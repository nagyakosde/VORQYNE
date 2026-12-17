-- VORQYNE: comment editing/threading, complaint hardening, frame inventory,
-- server-side COIN frame purchases and daily fortune wheel.
-- Prepared only; apply with explicit owner approval. No live commerce.

-- Comments: own-row body update + same-post parent validation.
grant update(body) on public.comments to authenticated;
drop policy if exists "Update own comment" on public.comments;
create policy "Update own comment" on public.comments
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.validate_comment_parent()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.comments
    where id = new.parent_id and post_id = new.post_id and parent_id is null
  ) then
    raise exception 'Invalid parent comment' using errcode = '22023';
  end if;
  return new;
end;
$$;
drop trigger if exists comments_validate_parent on public.comments;
create trigger comments_validate_parent
before insert or update of parent_id, post_id on public.comments
for each row execute function public.validate_comment_parent();

-- Complaints: keep content_id text for Movie ids, validate known categories.
alter table public.complaints
  alter column reporter_id set not null,
  alter column category set not null,
  alter column details set not null;
alter table public.complaints drop constraint if exists complaints_category_check;
alter table public.complaints add constraint complaints_category_check
  check (category in ('Zaklatás','Gyűlöletbeszéd','Spam','Csalás','Szexuális tartalom','Erőszak','Egyéb'));
alter table public.complaints drop constraint if exists complaints_details_length;
alter table public.complaints add constraint complaints_details_length
  check (char_length(details) between 1 and 1000);
create index if not exists complaints_created_idx on public.complaints(created_at desc);
grant insert, select on public.complaints to authenticated;

-- Frame catalogue and account-bound inventory.
create table if not exists public.frame_catalog (
  id text primary key,
  name text not null,
  group_name text not null,
  price bigint not null check (price >= 0),
  active boolean not null default true
);
insert into public.frame_catalog(id,name,group_name,price) values
  ('basic1','Neon Kristály','Alap dizájnos',50),
  ('basic2','Rózsaszín Fénykorona','Alap dizájnos',80),
  ('mid1','Lila Csillagaura','Közepes',200),
  ('mid2','Kék Gyöngyhullám','Közepes',300),
  ('adv1','Kristály Korona','Haladó',700),
  ('adv2','Tűzgyűrű','Haladó',1000),
  ('prem1','Lángörvény','Prémium',2500),
  ('prem2','Jégkristály Korona','Prémium',5000)
on conflict(id) do update set name=excluded.name, group_name=excluded.group_name,
  price=excluded.price, active=true;

create table if not exists public.user_frames (
  user_id uuid not null references public.profiles(id) on delete cascade,
  frame_id text not null references public.frame_catalog(id),
  source text not null check (source in ('purchase','wheel','grant')),
  acquired_at timestamptz not null default now(),
  primary key(user_id, frame_id)
);
create table if not exists public.wheel_state (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  last_spin_at timestamptz
);
create table if not exists public.wheel_spins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  prize_type text not null check (prize_type in ('coin','frame','duplicate_frame_coin')),
  prize_amount bigint not null default 0 check (prize_amount >= 0),
  frame_id text references public.frame_catalog(id),
  created_at timestamptz not null default now()
);

alter table public.frame_catalog enable row level security;
alter table public.user_frames enable row level security;
alter table public.wheel_state enable row level security;
alter table public.wheel_spins enable row level security;
drop policy if exists "Frame catalogue readable" on public.frame_catalog;
create policy "Frame catalogue readable" on public.frame_catalog for select to anon,authenticated using(active=true);
drop policy if exists "Read own frames" on public.user_frames;
create policy "Read own frames" on public.user_frames for select to authenticated using(auth.uid()=user_id);
drop policy if exists "Read own wheel state" on public.wheel_state;
create policy "Read own wheel state" on public.wheel_state for select to authenticated using(auth.uid()=user_id);
drop policy if exists "Read own wheel spins" on public.wheel_spins;
create policy "Read own wheel spins" on public.wheel_spins for select to authenticated using(auth.uid()=user_id);
grant select on public.frame_catalog to anon,authenticated;
grant select on public.user_frames,public.wheel_state,public.wheel_spins to authenticated;

-- Ledger types for frame purchase and wheel prize.
alter table public.coin_transactions drop constraint if exists coin_transactions_transaction_type_check;
alter table public.coin_transactions add constraint coin_transactions_transaction_type_check
  check (transaction_type in ('purchase','gift_sent','gift_received','refund','adjustment','frame_purchase','wheel_prize'));

create or replace function public.buy_frame(p_frame_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_price bigint; v_balance bigint; v_unlimited boolean := false;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  select price into v_price from public.frame_catalog where id=p_frame_id and active=true;
  if v_price is null then raise exception 'Frame unavailable' using errcode='22023'; end if;
  insert into public.coin_wallets(user_id,balance) values(v_user,0) on conflict(user_id) do nothing;
  select balance,coalesce(unlimited,false) into v_balance,v_unlimited
    from public.coin_wallets where user_id=v_user for update;
  if exists(select 1 from public.user_frames where user_id=v_user and frame_id=p_frame_id) then
    return jsonb_build_object('owned',true,'already_owned',true,'balance',v_balance,'unlimited',v_unlimited);
  end if;
  if not v_unlimited and v_balance < v_price then
    raise exception 'Insufficient COIN balance' using errcode='22003';
  end if;
  if not v_unlimited and v_price > 0 then
    update public.coin_wallets set balance=balance-v_price,updated_at=now() where user_id=v_user;
    insert into public.coin_transactions(user_id,delta,transaction_type,description)
      values(v_user,-v_price,'frame_purchase','Profilkép keret vásárlása: '||p_frame_id);
    v_balance := v_balance - v_price;
  end if;
  insert into public.user_frames(user_id,frame_id,source) values(v_user,p_frame_id,'purchase');
  return jsonb_build_object('owned',true,'already_owned',false,'balance',v_balance,'unlimited',v_unlimited);
end;
$$;

create or replace function public.select_frame(p_frame_id text)
returns text language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_frame_id is not null and not exists(
    select 1 from public.user_frames where user_id=v_user and frame_id=p_frame_id
  ) then raise exception 'Frame not owned' using errcode='22023'; end if;
  update public.profiles set frame_id=p_frame_id where id=v_user;
  return p_frame_id;
end;
$$;

create or replace function public.spin_wheel()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_last timestamptz; v_roll double precision;
  v_amount bigint := 0; v_frame text := null; v_type text; v_balance bigint;
  v_unlimited boolean := false; v_next timestamptz;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  insert into public.wheel_state(user_id) values(v_user) on conflict(user_id) do nothing;
  insert into public.coin_wallets(user_id,balance) values(v_user,0) on conflict(user_id) do nothing;
  select last_spin_at into v_last from public.wheel_state where user_id=v_user for update;
  if v_last is not null and v_last + interval '24 hours' > now() then
    raise exception 'Wheel cooldown active' using errcode='22023',
      detail = (v_last + interval '24 hours')::text;
  end if;
  select balance,coalesce(unlimited,false) into v_balance,v_unlimited
    from public.coin_wallets where user_id=v_user for update;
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
    if not v_unlimited then
      update public.coin_wallets set balance=balance+v_amount,updated_at=now() where user_id=v_user;
      v_balance := v_balance + v_amount;
    end if;
    insert into public.coin_transactions(user_id,delta,transaction_type,description)
      values(v_user,v_amount,'wheel_prize','Szerencsekerék nyeremény');
  end if;
  update public.wheel_state set last_spin_at=now() where user_id=v_user returning last_spin_at + interval '24 hours' into v_next;
  insert into public.wheel_spins(user_id,prize_type,prize_amount,frame_id)
    values(v_user,v_type,v_amount,v_frame);
  return jsonb_build_object('prize_type',v_type,'amount',v_amount,'frame_id',v_frame,
    'next_spin_at',v_next,'balance',v_balance,'unlimited',v_unlimited);
end;
$$;

revoke all on function public.buy_frame(text) from public;
revoke all on function public.select_frame(text) from public;
revoke all on function public.spin_wheel() from public;
grant execute on function public.buy_frame(text) to authenticated;
grant execute on function public.select_frame(text) to authenticated;
grant execute on function public.spin_wheel() to authenticated;
