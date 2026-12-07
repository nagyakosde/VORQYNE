-- VORQYNE: initial social backend schema
-- Apply once to a new Supabase project using the SQL Editor.
-- COIN purchase credits are deliberately server-only: never credit purchases
-- from the mobile client and never expose the service-role key in the app.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default '',
  avatar_url text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_length check (username is null or char_length(username) between 3 and 24),
  constraint profiles_bio_length check (char_length(bio) <= 160)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_url text not null,
  media_type text not null check (media_type in ('video','image')),
  caption text not null default '',
  visibility text not null default 'public' check (visibility in ('public','followers','private')),
  status text not null default 'published' check (status in ('draft','published','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_caption_length check (char_length(caption) <= 2200)
);
create index if not exists posts_feed_idx on public.posts(created_at desc) where status='published' and visibility='public';
create index if not exists posts_user_idx on public.posts(user_id,created_at desc);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(follower_id,following_id),
  constraint follows_no_self_follow check(follower_id <> following_id)
);
create index if not exists follows_following_idx on public.follows(following_id);

create table if not exists public.post_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,post_id)
);
create table if not exists public.post_bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,post_id)
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check(char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments(post_id,created_at);

create table if not exists public.gifts (
  id text primary key,
  name text not null,
  emoji text not null,
  coin_cost bigint not null check(coin_cost > 0),
  asset_url text,
  active boolean not null default true,
  sort_order integer not null default 0
);
insert into public.gifts(id,name,emoji,coin_cost,sort_order) values
 ('rose','Rózsa','🌹',10,1),('heart','Szív','💜',50,2),
 ('crystal','Kristály','💎',100,3),('car','Autó','🏎️',1000,4),
 ('rocket','Rakéta','🚀',5000,5),('castle','Kastély','🏰',10000,6),
 ('phoenix','Főnix','🔥',15000,7),('galaxy','Galaxis','🌌',25000,8)
on conflict(id) do update set name=excluded.name,emoji=excluded.emoji,coin_cost=excluded.coin_cost,sort_order=excluded.sort_order;

create table if not exists public.coin_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check(balance >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  delta bigint not null check(delta <> 0),
  transaction_type text not null check(transaction_type in ('purchase','gift_sent','gift_received','refund','adjustment')),
  reference_id uuid,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists coin_transactions_user_idx on public.coin_transactions(user_id,created_at desc);

create table if not exists public.gift_events (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  gift_id text not null references public.gifts(id),
  quantity integer not null check(quantity between 1 and 100),
  coins_total bigint not null check(coins_total > 0),
  post_id uuid references public.posts(id) on delete set null,
  live_session_id uuid,
  created_at timestamptz not null default now(),
  constraint gift_events_no_self_gift check(sender_id <> receiver_id)
);
create index if not exists gift_events_live_idx on public.gift_events(live_session_id,created_at) where live_session_id is not null;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  notification_type text not null check(notification_type in ('follow','like','comment','gift','system')),
  entity_id uuid,
  message text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_idx on public.notifications(recipient_id,created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end;
$$;
drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists posts_touch_updated_at on public.posts;
create trigger posts_touch_updated_at before update on public.posts for each row execute function public.touch_updated_at();

create or replace function public.handle_new_vorqyne_user()
returns trigger language plpgsql security definer set search_path=public as $$
declare v_username text;
begin
  v_username := nullif(regexp_replace(coalesce(new.raw_user_meta_data->>'username',''),'[^a-zA-Z0-9_]','','g'),'');
  insert into public.profiles(id,username,display_name)
  values(new.id,
    case when v_username is not null and char_length(v_username) between 3 and 24 then v_username else null end,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''),nullif(split_part(coalesce(new.email,''),'@',1),''),'VORQYNE user'))
  on conflict(id) do nothing;
  insert into public.coin_wallets(user_id,balance) values(new.id,0) on conflict(user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_vorqyne on auth.users;
create trigger on_auth_user_created_vorqyne after insert on auth.users
for each row execute procedure public.handle_new_vorqyne_user();

-- Atomic transfer of existing COIN only. No purchase/mint endpoint is exposed.
create or replace function public.send_gift(
  p_receiver_id uuid, p_gift_id text, p_quantity integer default 1,
  p_post_id uuid default null, p_live_session_id uuid default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  v_sender uuid := auth.uid();
  v_cost bigint;
  v_total bigint;
  v_event uuid;
  v_balance bigint;
begin
  if v_sender is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_receiver_id is null or p_receiver_id=v_sender then raise exception 'Invalid receiver' using errcode='22023'; end if;
  if p_quantity is null or p_quantity not between 1 and 100 then raise exception 'Invalid quantity' using errcode='22023'; end if;
  select coin_cost into v_cost from public.gifts where id=p_gift_id and active=true;
  if v_cost is null then raise exception 'Gift unavailable' using errcode='22023'; end if;
  if not exists(select 1 from public.profiles where id=p_receiver_id) then raise exception 'Receiver not found' using errcode='23503'; end if;
  v_total := v_cost*p_quantity;
  insert into public.coin_wallets(user_id,balance) values(v_sender,0) on conflict(user_id) do nothing;
  insert into public.coin_wallets(user_id,balance) values(p_receiver_id,0) on conflict(user_id) do nothing;
  perform 1 from public.coin_wallets where user_id in(v_sender,p_receiver_id) order by user_id for update;
  select balance into v_balance from public.coin_wallets where user_id=v_sender;
  if v_balance < v_total then raise exception 'Insufficient COIN balance' using errcode='22003'; end if;
  update public.coin_wallets set balance=balance-v_total,updated_at=now() where user_id=v_sender;
  update public.coin_wallets set balance=balance+v_total,updated_at=now() where user_id=p_receiver_id;
  insert into public.gift_events(sender_id,receiver_id,gift_id,quantity,coins_total,post_id,live_session_id)
  values(v_sender,p_receiver_id,p_gift_id,p_quantity,v_total,p_post_id,p_live_session_id) returning id into v_event;
  insert into public.coin_transactions(user_id,delta,transaction_type,reference_id,description) values
    (v_sender,-v_total,'gift_sent',v_event,'Ajándék küldése'),
    (p_receiver_id,v_total,'gift_received',v_event,'Ajándék fogadása');
  insert into public.notifications(recipient_id,actor_id,notification_type,entity_id,message)
  values(p_receiver_id,v_sender,'gift',v_event,'Új ajándékot kaptál');
  return v_event;
end;
$$;
revoke all on function public.send_gift(uuid,text,integer,uuid,uuid) from public;
grant execute on function public.send_gift(uuid,text,integer,uuid,uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.follows enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_bookmarks enable row level security;
alter table public.comments enable row level security;
alter table public.gifts enable row level security;
alter table public.coin_wallets enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.gift_events enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Profiles readable" on public.profiles;
create policy "Profiles readable" on public.profiles for select to anon,authenticated using(true);
drop policy if exists "Own profile update" on public.profiles;
create policy "Own profile update" on public.profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);

drop policy if exists "Public posts or own posts readable" on public.posts;
create policy "Public posts or own posts readable" on public.posts for select to anon,authenticated
using((status='published' and visibility='public') or auth.uid()=user_id);
drop policy if exists "Own posts insert" on public.posts;
create policy "Own posts insert" on public.posts for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "Own posts update" on public.posts;
create policy "Own posts update" on public.posts for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists "Own posts delete" on public.posts;
create policy "Own posts delete" on public.posts for delete to authenticated using(auth.uid()=user_id);

drop policy if exists "Follows readable" on public.follows;
create policy "Follows readable" on public.follows for select to anon,authenticated using(true);
drop policy if exists "Follow as self" on public.follows;
create policy "Follow as self" on public.follows for insert to authenticated with check(auth.uid()=follower_id);
drop policy if exists "Unfollow as self" on public.follows;
create policy "Unfollow as self" on public.follows for delete to authenticated using(auth.uid()=follower_id);

drop policy if exists "Likes readable" on public.post_likes;
create policy "Likes readable" on public.post_likes for select to anon,authenticated using(true);
drop policy if exists "Like as self" on public.post_likes;
create policy "Like as self" on public.post_likes for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "Unlike as self" on public.post_likes;
create policy "Unlike as self" on public.post_likes for delete to authenticated using(auth.uid()=user_id);

drop policy if exists "Own bookmarks readable" on public.post_bookmarks;
create policy "Own bookmarks readable" on public.post_bookmarks for select to authenticated using(auth.uid()=user_id);
drop policy if exists "Bookmark as self" on public.post_bookmarks;
create policy "Bookmark as self" on public.post_bookmarks for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "Remove own bookmark" on public.post_bookmarks;
create policy "Remove own bookmark" on public.post_bookmarks for delete to authenticated using(auth.uid()=user_id);

drop policy if exists "Comments readable" on public.comments;
create policy "Comments readable" on public.comments for select to anon,authenticated using(true);
drop policy if exists "Comment as self" on public.comments;
create policy "Comment as self" on public.comments for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "Delete own comment" on public.comments;
create policy "Delete own comment" on public.comments for delete to authenticated using(auth.uid()=user_id);

drop policy if exists "Active gifts readable" on public.gifts;
create policy "Active gifts readable" on public.gifts for select to anon,authenticated using(active=true);
drop policy if exists "Read own wallet" on public.coin_wallets;
create policy "Read own wallet" on public.coin_wallets for select to authenticated using(auth.uid()=user_id);
drop policy if exists "Read own coin ledger" on public.coin_transactions;
create policy "Read own coin ledger" on public.coin_transactions for select to authenticated using(auth.uid()=user_id);
drop policy if exists "Gift events participants read" on public.gift_events;
create policy "Gift events participants read" on public.gift_events for select to authenticated using(auth.uid()=sender_id or auth.uid()=receiver_id);
drop policy if exists "Read own notifications" on public.notifications;
create policy "Read own notifications" on public.notifications for select to authenticated using(auth.uid()=recipient_id);
drop policy if exists "Mark own notifications read" on public.notifications;
create policy "Mark own notifications read" on public.notifications for update to authenticated using(auth.uid()=recipient_id) with check(auth.uid()=recipient_id);

grant select on public.profiles,public.posts,public.follows,public.post_likes,public.comments,public.gifts to anon,authenticated;
grant insert,update,delete on public.posts to authenticated;
grant insert,delete on public.follows,public.post_likes,public.post_bookmarks,public.comments to authenticated;
grant select on public.post_bookmarks,public.coin_wallets,public.coin_transactions,public.gift_events,public.notifications to authenticated;
grant update(read_at) on public.notifications to authenticated;
-- Intentionally no client write grants on wallets, coin_transactions or gift_events.
