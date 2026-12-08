-- VORQYNE payment receipt ledger.
-- Payment rows are written only by a trusted server/webhook using service role.
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  provider_reference text,
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null default 'EUR' check (char_length(currency) = 3),
  status text not null check (status in ('pending','succeeded','failed','refunded','cancelled')),
  description text not null default 'VORQYNE COIN-vásárlás',
  receipt_url text,
  created_at timestamptz not null default now(),
  unique(provider, provider_reference)
);
create index if not exists payment_transactions_user_idx
  on public.payment_transactions(user_id, created_at desc);
alter table public.payment_transactions enable row level security;
drop policy if exists "Read own payment receipts" on public.payment_transactions;
create policy "Read own payment receipts" on public.payment_transactions
  for select to authenticated using (auth.uid() = user_id);
grant select on public.payment_transactions to authenticated;
revoke insert, update, delete on public.payment_transactions from anon, authenticated;


-- LIVE double-tap hearts are recorded per viewer and stream.
create table if not exists public.live_likes (
  live_session_id uuid not null references public.live_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  like_count bigint not null default 0 check (like_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (live_session_id, user_id)
);
alter table public.live_likes enable row level security;
drop policy if exists "Read live like totals" on public.live_likes;
create policy "Read live like totals" on public.live_likes
  for select to authenticated using (true);
grant select on public.live_likes to authenticated;

create or replace function public.send_live_heart(p_live_session_id uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_count bigint;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not exists (select 1 from public.live_sessions where id=p_live_session_id and status='live') then
    raise exception 'LIVE session unavailable' using errcode='22023';
  end if;
  insert into public.live_likes(live_session_id,user_id,like_count,updated_at)
  values(p_live_session_id,v_user,1,now())
  on conflict(live_session_id,user_id) do update
    set like_count=public.live_likes.like_count+1, updated_at=now()
  returning like_count into v_count;
  update public.live_sessions set activity_score=activity_score+1 where id=p_live_session_id;
  return v_count;
end;
$$;
revoke all on function public.send_live_heart(uuid) from public;
grant execute on function public.send_live_heart(uuid) to authenticated;


-- Aggregate LIVE hearts so the total can be shown to every viewer.
alter table public.live_sessions
  add column if not exists likes_total bigint not null default 0 check (likes_total >= 0);

update public.live_sessions s
set likes_total = coalesce((
  select sum(l.like_count) from public.live_likes l
  where l.live_session_id = s.id
), 0);

create or replace function public.send_live_heart(p_live_session_id uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_count bigint;
  v_total bigint;
begin
  if v_user is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if not exists (select 1 from public.live_sessions where id=p_live_session_id and status='live') then
    raise exception 'LIVE session unavailable' using errcode='22023';
  end if;
  insert into public.live_likes(live_session_id,user_id,like_count,updated_at)
  values(p_live_session_id,v_user,1,now())
  on conflict(live_session_id,user_id) do update
    set like_count=public.live_likes.like_count+1, updated_at=now()
  returning like_count into v_count;
  update public.live_sessions
    set activity_score=activity_score+1,
        likes_total=likes_total+1
    where id=p_live_session_id
    returning likes_total into v_total;
  return v_total;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='live_sessions'
  ) then
    alter publication supabase_realtime add table public.live_sessions;
  end if;
end $$;
