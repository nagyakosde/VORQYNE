-- VORQYNE GEMSTORM: two real users, shared-board duel, server-side state.
-- PREPARED ONLY. Do not run without Ákos explicit approval.
--
-- Money separation:
--   * public.coin_wallets        = LIVE gift COIN (real-money system), untouched here.
--   * public.vorqyne_coin_*      = VORQYNE COIN extra, no monetary value,
--                                  not redeemable for cash. Frames / wheel /
--                                  games belong to this ledger.
-- Anti-cheat: the client only sends intents (join queue, swap a/b, booster,
-- hammer cell, shuffle, forfeit) plus the match version it saw. Board
-- generation, refill randomness, match detection, scoring, turn/round flow,
-- stake escrow and winner payout all happen here, server-side.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- VORQYNE COIN separate ledger
-- ---------------------------------------------------------------------------
create table if not exists public.vorqyne_coin_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  escrowed bigint not null default 0 check (escrowed >= 0),
  starter_granted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.vorqyne_coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  delta bigint not null check (delta <> 0),
  balance_after bigint not null check (balance_after >= 0),
  transaction_type text not null check (transaction_type in
    ('starter_grant','frame_purchase','wheel_prize','game_stake_escrow',
     'game_payout','game_refund','adjustment')),
  match_id uuid,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists vorqyne_coin_tx_user_idx
  on public.vorqyne_coin_transactions(user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- GEMSTORM matchmaking + match state
-- ---------------------------------------------------------------------------
create table if not exists public.gemstorm_queue (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  stake bigint not null check (stake in (1,3,5,10)),
  board_size integer not null default 7 check (board_size in (7,8,9)),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '5 minutes'
);
create index if not exists gemstorm_queue_match_idx
  on public.gemstorm_queue(stake, board_size, created_at);

create table if not exists public.gemstorm_matches (
  id uuid primary key default gen_random_uuid(),
  player1 uuid not null references public.profiles(id) on delete cascade,
  player2 uuid not null references public.profiles(id) on delete cascade,
  stake bigint not null check (stake in (1,3,5,10)),
  board_size integer not null default 7 check (board_size in (7,8,9)),
  board integer[] not null,
  status text not null default 'active' check (status in ('active','finished')),
  current_turn uuid not null,
  round integer not null default 1 check (round between 1 and 4),
  moves_left integer not null default 2 check (moves_left >= 0),
  turn_deadline timestamptz not null default now() + interval '30 seconds',
  score1 bigint not null default 0,
  score2 bigint not null default 0,
  charge1 integer not null default 0 check (charge1 between 0 and 6),
  charge2 integer not null default 0 check (charge2 between 0 and 6),
  hammer1 boolean not null default true,
  hammer2 boolean not null default true,
  shuffle1 boolean not null default true,
  shuffle2 boolean not null default true,
  missed1 integer not null default 0,
  missed2 integer not null default 0,
  winner uuid,
  finish_reason text check (finish_reason in ('score','draw','forfeit','timeout')),
  version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint gemstorm_no_self_match check (player1 <> player2)
);
create index if not exists gemstorm_matches_p1_idx
  on public.gemstorm_matches(player1, status, created_at desc);
create index if not exists gemstorm_matches_p2_idx
  on public.gemstorm_matches(player2, status, created_at desc);

create table if not exists public.gemstorm_moves (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.gemstorm_matches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_move_id uuid,
  move_no bigint not null,
  action text not null check (action in ('swap','booster','hammer','shuffle','timeout','forfeit')),
  cell_a integer,
  cell_b integer,
  gained bigint not null default 0,
  combo integer not null default 0,
  board_after integer[] not null,
  created_at timestamptz not null default now(),
  unique (match_id, move_no)
);
create unique index if not exists gemstorm_moves_client_id_idx
  on public.gemstorm_moves(match_id, client_move_id) where client_move_id is not null;

create table if not exists public.gemstorm_stats (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  trophies bigint not null default 0 check (trophies >= 0),
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.vorqyne_coin_wallets enable row level security;
alter table public.vorqyne_coin_transactions enable row level security;
alter table public.gemstorm_queue enable row level security;
alter table public.gemstorm_matches enable row level security;
alter table public.gemstorm_moves enable row level security;
alter table public.gemstorm_stats enable row level security;

drop policy if exists "Read own vorqyne coin wallet" on public.vorqyne_coin_wallets;
create policy "Read own vorqyne coin wallet" on public.vorqyne_coin_wallets
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Read own vorqyne coin ledger" on public.vorqyne_coin_transactions;
create policy "Read own vorqyne coin ledger" on public.vorqyne_coin_transactions
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Read own queue row" on public.gemstorm_queue;
create policy "Read own queue row" on public.gemstorm_queue
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Participants read match" on public.gemstorm_matches;
create policy "Participants read match" on public.gemstorm_matches
  for select to authenticated using (auth.uid() in (player1, player2));
drop policy if exists "Participants read moves" on public.gemstorm_moves;
create policy "Participants read moves" on public.gemstorm_moves
  for select to authenticated using (exists (
    select 1 from public.gemstorm_matches m
    where m.id = match_id and auth.uid() in (m.player1, m.player2)));
drop policy if exists "Read own gemstorm stats" on public.gemstorm_stats;
create policy "Read own gemstorm stats" on public.gemstorm_stats
  for select to authenticated using (auth.uid() = user_id);

-- Read-only for clients. Every write goes through the RPCs below.
grant select on public.vorqyne_coin_wallets, public.vorqyne_coin_transactions,
  public.gemstorm_queue, public.gemstorm_matches, public.gemstorm_moves,
  public.gemstorm_stats to authenticated;

-- Live updates for both players (queue match found + opponent moves).
do $$
begin
  alter publication supabase_realtime add table public.gemstorm_matches;
exception when duplicate_object then null; when undefined_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.gemstorm_queue;
exception when duplicate_object then null; when undefined_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Internal helpers (not callable by clients)
-- ---------------------------------------------------------------------------
create or replace function public.vc_ensure_wallet(p_user uuid)
returns public.vorqyne_coin_wallets
language plpgsql security definer set search_path = public as $$
declare v_wallet public.vorqyne_coin_wallets;
begin
  insert into public.vorqyne_coin_wallets(user_id) values (p_user)
    on conflict (user_id) do nothing;
  select * into v_wallet from public.vorqyne_coin_wallets
    where user_id = p_user for update;
  if not v_wallet.starter_granted then
    update public.vorqyne_coin_wallets
      set balance = balance + 100, starter_granted = true, updated_at = now()
      where user_id = p_user returning * into v_wallet;
    insert into public.vorqyne_coin_transactions
      (user_id, delta, balance_after, transaction_type, description)
      values (p_user, 100, v_wallet.balance, 'starter_grant',
              'VORQYNE COIN kezdő egyenleg (pénzbeli értéke nincs)');
  end if;
  return v_wallet;
end;
$$;

-- Caller must already hold the wallet row lock (vc_ensure_wallet / ordered lock).
create or replace function public.vc_apply(
  p_user uuid, p_delta bigint, p_type text, p_match uuid, p_desc text)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_balance bigint;
begin
  select balance into v_balance from public.vorqyne_coin_wallets
    where user_id = p_user for update;
  if v_balance is null then raise exception 'Wallet missing' using errcode = '22023'; end if;
  if v_balance + p_delta < 0 then
    raise exception 'Insufficient VORQYNE COIN balance' using errcode = '22003';
  end if;
  update public.vorqyne_coin_wallets
    set balance = balance + p_delta, updated_at = now()
    where user_id = p_user returning balance into v_balance;
  insert into public.vorqyne_coin_transactions
    (user_id, delta, balance_after, transaction_type, match_id, description)
    values (p_user, p_delta, v_balance, p_type, p_match, p_desc);
  return v_balance;
end;
$$;

create or replace function public.gem_base(p_value integer)
returns integer language sql immutable as $$
  select case when p_value >= 10 then p_value - 10 else p_value end;
$$;

-- Matched cells + longest run, mirroring games.tsx findMatchGroups.
create or replace function public.gem_matches(
  p_board integer[], p_size integer,
  out matched integer[], out longest integer, out longest_group integer[])
language plpgsql immutable as $$
declare
  r integer; c integer; e integer; v integer; grp integer[];
begin
  matched := '{}'; longest := 0; longest_group := '{}';
  for r in 0 .. p_size - 1 loop
    c := 0;
    while c < p_size loop
      v := public.gem_base(p_board[r * p_size + c + 1]); e := c + 1;
      while e < p_size and public.gem_base(p_board[r * p_size + e + 1]) = v loop
        e := e + 1;
      end loop;
      if v >= 0 and e - c >= 3 then
        select array_agg(r * p_size + k) into grp from generate_series(c, e - 1) k;
        matched := matched || grp;
        if e - c > longest then longest := e - c; longest_group := grp; end if;
      end if;
      c := e;
    end loop;
  end loop;
  for c in 0 .. p_size - 1 loop
    r := 0;
    while r < p_size loop
      v := public.gem_base(p_board[r * p_size + c + 1]); e := r + 1;
      while e < p_size and public.gem_base(p_board[e * p_size + c + 1]) = v loop
        e := e + 1;
      end loop;
      if v >= 0 and e - r >= 3 then
        select array_agg(k * p_size + c) into grp from generate_series(r, e - 1) k;
        matched := matched || grp;
        if e - r > longest then longest := e - r; longest_group := grp; end if;
      end if;
      r := e;
    end loop;
  end loop;
  select coalesce(array_agg(distinct x), '{}') into matched from unnest(matched) x;
end;
$$;

create or replace function public.gem_has_move(p_board integer[], p_size integer)
returns boolean language plpgsql immutable as $$
declare i integer; j integer; b integer[]; m integer[]; l integer; g integer[];
begin
  for i in 0 .. p_size * p_size - 1 loop
    foreach j in array array[
      case when i % p_size + 1 < p_size then i + 1 else -1 end,
      case when i / p_size + 1 < p_size then i + p_size else -1 end]
    loop
      if j < 0 then continue; end if;
      b := p_board; b[i + 1] := p_board[j + 1]; b[j + 1] := p_board[i + 1];
      select matched, longest, longest_group into m, l, g
        from public.gem_matches(b, p_size);
      if coalesce(array_length(m, 1), 0) > 0 then return true; end if;
    end loop;
  end loop;
  return false;
end;
$$;

create or replace function public.gem_gen_board(p_size integer)
returns integer[] language plpgsql volatile as $$
declare
  attempt integer; i integer; gem integer; board integer[];
begin
  for attempt in 1 .. 80 loop
    board := '{}';
    for i in 0 .. p_size * p_size - 1 loop
      gem := floor(random() * 6)::integer;
      while (i % p_size >= 2 and board[i] = gem and board[i - 1] = gem)
         or (i >= p_size * 2 and board[i - p_size + 1] = gem
             and board[i - p_size * 2 + 1] = gem) loop
        gem := floor(random() * 6)::integer;
      end loop;
      board := board || gem;
    end loop;
    if public.gem_has_move(board, p_size) then return board; end if;
  end loop;
  select array_agg((k % 6)) into board from generate_series(0, p_size * p_size - 1) k;
  return board;
end;
$$;

create or replace function public.gem_collapse(
  p_board integer[], p_cleared integer[], p_size integer)
returns integer[] language plpgsql volatile as $$
declare
  board integer[] := p_board; c integer; r integer; kept integer[]; k integer;
begin
  foreach k in array coalesce(p_cleared, '{}') loop board[k + 1] := -1; end loop;
  for c in 0 .. p_size - 1 loop
    kept := '{}';
    for r in reverse p_size - 1 .. 0 loop
      if board[r * p_size + c + 1] >= 0 then
        kept := kept || board[r * p_size + c + 1];
      end if;
    end loop;
    for r in reverse p_size - 1 .. 0 loop
      k := p_size - r;
      board[r * p_size + c + 1] := case
        when k <= coalesce(array_length(kept, 1), 0) then kept[k]
        else floor(random() * 6)::integer end;
    end loop;
  end loop;
  return board;
end;
$$;

-- Cascade resolution, mirroring games.tsx resolveMatch scoring:
-- cleared * 50 * combo + 200 for a 4+ run; blue stars (gem 2) charge booster;
-- 4+ grants an extra move and leaves a special gem (base + 10) that explodes
-- its row and column when matched.
create or replace function public.gem_resolve(
  p_board integer[], p_size integer, p_preferred integer,
  out board integer[], out gained bigint, out blue_stars integer,
  out extra_move boolean, out combo integer)
language plpgsql volatile as $$
declare
  matched integer[]; longest integer; grp integer[]; cleared integer[];
  special integer; expanded boolean; i integer; k integer; preferred integer := p_preferred;
begin
  board := p_board; gained := 0; blue_stars := 0; extra_move := false; combo := 0;
  loop
    select m.matched, m.longest, m.longest_group into matched, longest, grp
      from public.gem_matches(board, p_size) m;
    exit when coalesce(array_length(matched, 1), 0) = 0;
    combo := combo + 1;
    if longest >= 4 then extra_move := true; end if;
    expanded := true;
    while expanded loop
      expanded := false;
      foreach i in array matched loop
        if board[i + 1] >= 10 then
          for k in 0 .. p_size - 1 loop
            if not ((i / p_size) * p_size + k = any(matched)) then
              matched := matched || ((i / p_size) * p_size + k); expanded := true;
            end if;
            if not (k * p_size + (i % p_size) = any(matched)) then
              matched := matched || (k * p_size + (i % p_size)); expanded := true;
            end if;
          end loop;
        end if;
      end loop;
    end loop;
    special := -1;
    if longest >= 4 then
      special := case when preferred = any(grp) then preferred
                      else grp[array_length(grp, 1) / 2 + 1] end;
      if board[special + 1] >= 10 then special := -1; end if;
    end if;
    select coalesce(array_agg(x), '{}') into cleared
      from unnest(matched) x where x <> special;
    blue_stars := blue_stars + (
      select count(*) from unnest(cleared) x
      where public.gem_base(board[x + 1]) = 2);
    gained := gained + coalesce(array_length(cleared, 1), 0) * 50 * combo
              + case when longest >= 4 then 200 else 0 end;
    if special >= 0 then
      board[special + 1] := public.gem_base(board[special + 1]) + 10;
    end if;
    board := public.gem_collapse(board, cleared, p_size);
    preferred := -1;
  end loop;
  if not public.gem_has_move(board, p_size) then
    board := public.gem_shuffle(board, p_size);
  end if;
end;
$$;

create or replace function public.gem_shuffle(p_board integer[], p_size integer)
returns integer[] language plpgsql volatile as $$
declare
  attempt integer; i integer; j integer; tmp integer; board integer[];
  matched integer[]; longest integer; grp integer[];
begin
  for attempt in 1 .. 120 loop
    board := p_board;
    for i in reverse array_length(board, 1) .. 2 loop
      j := 1 + floor(random() * i)::integer;
      tmp := board[i]; board[i] := board[j]; board[j] := tmp;
    end loop;
    select m.matched, m.longest, m.longest_group into matched, longest, grp
      from public.gem_matches(board, p_size) m;
    if coalesce(array_length(matched, 1), 0) = 0
       and public.gem_has_move(board, p_size) then
      return board;
    end if;
  end loop;
  return public.gem_gen_board(p_size);
end;
$$;

-- Booster / hammer clear, mirroring games.tsx clearMatchCells (60 per cell).
create or replace function public.gem_clear(
  p_board integer[], p_size integer, p_cells integer[],
  out board integer[], out gained bigint, out blue_stars integer,
  out extra_move boolean, out combo integer)
language plpgsql volatile as $$
declare r record;
begin
  blue_stars := (select count(*) from unnest(p_cells) x
                 where public.gem_base(p_board[x + 1]) = 2);
  gained := coalesce(array_length(p_cells, 1), 0) * 60;
  board := public.gem_collapse(p_board, p_cells, p_size);
  select * into r from public.gem_resolve(board, p_size, -1);
  board := r.board; gained := gained + r.gained;
  blue_stars := blue_stars + r.blue_stars;
  extra_move := r.extra_move; combo := r.combo;
end;
$$;

create or replace function public.gem_match_json(p_match public.gemstorm_matches)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p_match.id, 'status', p_match.status,
    'stake', p_match.stake, 'board_size', p_match.board_size,
    'board', to_jsonb(p_match.board),
    'player1', p_match.player1, 'player2', p_match.player2,
    'player1_name', (select coalesce(nullif(display_name,''), username)
                     from public.profiles where id = p_match.player1),
    'player2_name', (select coalesce(nullif(display_name,''), username)
                     from public.profiles where id = p_match.player2),
    'current_turn', p_match.current_turn,
    'round', p_match.round, 'moves_left', p_match.moves_left,
    'turn_deadline', p_match.turn_deadline,
    'score1', p_match.score1, 'score2', p_match.score2,
    'charge1', p_match.charge1, 'charge2', p_match.charge2,
    'hammer1', p_match.hammer1, 'hammer2', p_match.hammer2,
    'shuffle1', p_match.shuffle1, 'shuffle2', p_match.shuffle2,
    'winner', p_match.winner, 'finish_reason', p_match.finish_reason,
    'version', p_match.version);
$$;

-- Settle escrow + trophies exactly once. Caller holds the match row lock and
-- the match is still active.
create or replace function public.gem_settle(
  p_match public.gemstorm_matches, p_winner uuid, p_reason text)
returns public.gemstorm_matches
language plpgsql security definer set search_path = public as $$
declare
  m public.gemstorm_matches := p_match;
  loser uuid;
begin
  perform public.vc_ensure_wallet(m.player1);
  perform public.vc_ensure_wallet(m.player2);
  perform 1 from public.vorqyne_coin_wallets
    where user_id in (m.player1, m.player2) order by user_id for update;
  update public.vorqyne_coin_wallets
    set escrowed = greatest(0, escrowed - m.stake), updated_at = now()
    where user_id in (m.player1, m.player2);

  insert into public.gemstorm_stats(user_id) values (m.player1), (m.player2)
    on conflict (user_id) do nothing;

  if p_winner is null then
    perform public.vc_apply(m.player1, m.stake, 'game_refund', m.id,
      'VORQYNE GEMSTORM döntetlen, tét vissza');
    perform public.vc_apply(m.player2, m.stake, 'game_refund', m.id,
      'VORQYNE GEMSTORM döntetlen, tét vissza');
    update public.gemstorm_stats set draws = draws + 1, updated_at = now()
      where user_id in (m.player1, m.player2);
  else
    loser := case when p_winner = m.player1 then m.player2 else m.player1 end;
    perform public.vc_apply(p_winner, m.stake * 2, 'game_payout', m.id,
      'VORQYNE GEMSTORM győzelem, kétszeres tét');
    update public.gemstorm_stats
      set wins = wins + 1, trophies = trophies + 10 + m.stake, updated_at = now()
      where user_id = p_winner;
    update public.gemstorm_stats
      set losses = losses + 1,
          trophies = greatest(0, trophies - 5), updated_at = now()
      where user_id = loser;
  end if;

  update public.gemstorm_matches
    set status = 'finished', winner = p_winner, finish_reason = p_reason,
        finished_at = now(), updated_at = now(), version = version + 1
    where id = m.id returning * into m;
  return m;
end;
$$;

-- Advance turn/round after the current player's moves run out.
-- Returns the (possibly finished) match. Caller holds the row lock.
create or replace function public.gem_advance(p_match public.gemstorm_matches)
returns public.gemstorm_matches
language plpgsql security definer set search_path = public as $$
declare m public.gemstorm_matches := p_match; other uuid;
begin
  other := case when m.current_turn = m.player1 then m.player2 else m.player1 end;
  -- Round ends when player2's turn ends; player1 always opens a round.
  if m.current_turn = m.player2 and m.round >= 4 then
    return public.gem_settle(m,
      case when m.score1 > m.score2 then m.player1
           when m.score2 > m.score1 then m.player2 else null end,
      case when m.score1 = m.score2 then 'draw' else 'score' end);
  end if;
  update public.gemstorm_matches set
    current_turn = other,
    round = case when m.current_turn = m.player2 then m.round + 1 else m.round end,
    moves_left = 2,
    turn_deadline = now() + interval '30 seconds',
    updated_at = now(), version = version + 1
    where id = m.id returning * into m;
  return m;
end;
$$;

-- If the turn deadline passed, the player to move loses the turn.
-- Two missed turns in a row lose the match. Caller holds the row lock.
create or replace function public.gem_apply_timeout(p_match public.gemstorm_matches)
returns public.gemstorm_matches
language plpgsql security definer set search_path = public as $$
declare m public.gemstorm_matches := p_match; missed integer; other uuid;
begin
  if m.status <> 'active' or now() <= m.turn_deadline then return m; end if;
  other := case when m.current_turn = m.player1 then m.player2 else m.player1 end;
  update public.gemstorm_matches set
    missed1 = missed1 + case when m.current_turn = m.player1 then 1 else 0 end,
    missed2 = missed2 + case when m.current_turn = m.player2 then 1 else 0 end,
    updated_at = now()
    where id = m.id returning * into m;
  missed := case when m.current_turn = m.player1 then m.missed1 else m.missed2 end;
  insert into public.gemstorm_moves(match_id, user_id, move_no, action, board_after)
    values (m.id, m.current_turn, m.version, 'timeout', m.board)
    on conflict (match_id, move_no) do nothing;
  if missed >= 2 then
    return public.gem_settle(m, other, 'timeout');
  end if;
  return public.gem_advance(m);
end;
$$;

-- Shared guard for move RPCs: lock match, apply timeout, validate actor,
-- turn and optimistic version, honour client_move_id idempotency.
create or replace function public.gem_lock_match(
  p_match_id uuid, p_user uuid, p_version bigint, p_client_move_id uuid,
  out m public.gemstorm_matches, out already_done boolean)
language plpgsql security definer set search_path = public as $$
begin
  already_done := false;
  select * into m from public.gemstorm_matches where id = p_match_id for update;
  if m.id is null then raise exception 'Match not found' using errcode = '22023'; end if;
  if p_user not in (m.player1, m.player2) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  if p_client_move_id is not null and exists (
    select 1 from public.gemstorm_moves
    where match_id = m.id and client_move_id = p_client_move_id) then
    already_done := true; return;
  end if;
  m := public.gem_apply_timeout(m);
  if m.status <> 'active' then
    raise exception 'Match already finished' using errcode = '22023';
  end if;
  if m.current_turn <> p_user then
    raise exception 'Not your turn' using errcode = '22023';
  end if;
  if p_version is not null and p_version <> m.version then
    raise exception 'Stale match version, refresh' using errcode = '40001';
  end if;
end;
$$;

-- Apply a resolved action to scores/charge and persist board + move log.
create or replace function public.gem_apply_action(
  p_match public.gemstorm_matches, p_user uuid, p_action text,
  p_a integer, p_b integer, p_client_move_id uuid,
  p_board integer[], p_gained bigint, p_blue integer,
  p_extra boolean, p_combo integer, p_consume_move boolean)
returns public.gemstorm_matches
language plpgsql security definer set search_path = public as $$
declare m public.gemstorm_matches := p_match; is_p1 boolean := p_user = m.player1;
begin
  insert into public.gemstorm_moves
    (match_id, user_id, client_move_id, move_no, action, cell_a, cell_b,
     gained, combo, board_after)
    values (m.id, p_user, p_client_move_id, m.version, p_action, p_a, p_b,
            p_gained, p_combo, p_board);
  update public.gemstorm_matches set
    board = p_board,
    score1 = score1 + case when is_p1 then p_gained else 0 end,
    score2 = score2 + case when is_p1 then 0 else p_gained end,
    charge1 = case when is_p1 then least(6, charge1 + p_blue) else charge1 end,
    charge2 = case when is_p1 then charge2 else least(6, charge2 + p_blue) end,
    moves_left = moves_left
      - case when p_consume_move then 1 else 0 end
      + case when p_extra then 1 else 0 end,
    missed1 = case when is_p1 then 0 else missed1 end,
    missed2 = case when is_p1 then missed2 else 0 end,
    updated_at = now(), version = version + 1
    where id = m.id returning * into m;
  if m.moves_left <= 0 then
    m := public.gem_advance(m);
  end if;
  return m;
end;
$$;

-- ---------------------------------------------------------------------------
-- Client RPCs
-- ---------------------------------------------------------------------------
create or replace function public.vorqyne_coin_balance()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); w public.vorqyne_coin_wallets;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  w := public.vc_ensure_wallet(v_user);
  return jsonb_build_object('balance', w.balance, 'escrowed', w.escrowed,
    'monetary_value', false);
end;
$$;

-- Join matchmaking. Pairs with the oldest waiting player at the same stake
-- and board size, escrows both stakes and creates the shared-board match.
-- player1 is randomised so the starting player is fair; player1 opens rounds.
create or replace function public.gemstorm_join_queue(
  p_stake bigint, p_board_size integer default 7)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  opponent uuid; first_player uuid; second_player uuid;
  m public.gemstorm_matches; w public.vorqyne_coin_wallets;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_stake not in (1,3,5,10) then
    raise exception 'Invalid stake' using errcode = '22023';
  end if;
  if p_board_size not in (7,8,9) then
    raise exception 'Invalid board size' using errcode = '22023';
  end if;
  w := public.vc_ensure_wallet(v_user);
  if w.balance < p_stake then
    raise exception 'Insufficient VORQYNE COIN balance' using errcode = '22003';
  end if;

  select * into m from public.gemstorm_matches
    where status = 'active' and v_user in (player1, player2)
    order by created_at desc limit 1;
  if m.id is not null then
    return jsonb_build_object('status', 'matched', 'match', public.gem_match_json(m));
  end if;

  perform pg_advisory_xact_lock(
    hashtext('gemstorm_queue_' || p_stake || '_' || p_board_size));
  delete from public.gemstorm_queue where expires_at <= now();

  select user_id into opponent from public.gemstorm_queue
    where stake = p_stake and board_size = p_board_size and user_id <> v_user
    order by created_at asc limit 1 for update skip locked;

  if opponent is null then
    insert into public.gemstorm_queue(user_id, stake, board_size)
      values (v_user, p_stake, p_board_size)
      on conflict (user_id) do update
        set stake = excluded.stake, board_size = excluded.board_size,
            created_at = now(), expires_at = now() + interval '5 minutes';
    return jsonb_build_object('status', 'waiting', 'stake', p_stake,
      'board_size', p_board_size);
  end if;

  -- Escrow both stakes atomically; abort pairing if either cannot pay.
  perform public.vc_ensure_wallet(opponent);
  perform 1 from public.vorqyne_coin_wallets
    where user_id in (v_user, opponent) order by user_id for update;
  if exists (select 1 from public.vorqyne_coin_wallets
             where user_id in (v_user, opponent) and balance < p_stake) then
    delete from public.gemstorm_queue where user_id = opponent;
    insert into public.gemstorm_queue(user_id, stake, board_size)
      values (v_user, p_stake, p_board_size)
      on conflict (user_id) do update
        set stake = excluded.stake, board_size = excluded.board_size,
            created_at = now(), expires_at = now() + interval '5 minutes';
    return jsonb_build_object('status', 'waiting', 'stake', p_stake,
      'board_size', p_board_size);
  end if;

  if random() < 0.5 then first_player := v_user; second_player := opponent;
  else first_player := opponent; second_player := v_user; end if;

  insert into public.gemstorm_matches
    (player1, player2, stake, board_size, board, current_turn)
    values (first_player, second_player, p_stake, p_board_size,
            public.gem_gen_board(p_board_size), first_player)
    returning * into m;

  perform public.vc_apply(v_user, -p_stake, 'game_stake_escrow', m.id,
    'VORQYNE GEMSTORM tét zárolása');
  perform public.vc_apply(opponent, -p_stake, 'game_stake_escrow', m.id,
    'VORQYNE GEMSTORM tét zárolása');
  update public.vorqyne_coin_wallets
    set escrowed = escrowed + p_stake, updated_at = now()
    where user_id in (v_user, opponent);
  delete from public.gemstorm_queue where user_id in (v_user, opponent);

  return jsonb_build_object('status', 'matched', 'match', public.gem_match_json(m));
end;
$$;

create or replace function public.gemstorm_cancel_queue()
returns boolean language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  delete from public.gemstorm_queue where user_id = v_user;
  return true;
end;
$$;

create or replace function public.gemstorm_get_match(p_match_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); m public.gemstorm_matches;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into m from public.gemstorm_matches where id = p_match_id for update;
  if m.id is null then raise exception 'Match not found' using errcode = '22023'; end if;
  if v_user not in (m.player1, m.player2) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  m := public.gem_apply_timeout(m);
  return public.gem_match_json(m);
end;
$$;

create or replace function public.gemstorm_move(
  p_match_id uuid, p_a integer, p_b integer,
  p_version bigint default null, p_client_move_id uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); m public.gemstorm_matches; done boolean; lm record;
  board integer[]; matched integer[]; longest integer; grp integer[]; r record;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into lm
    from public.gem_lock_match(p_match_id, v_user, p_version, p_client_move_id);
  m := lm.m; done := lm.already_done;
  if done then return public.gem_match_json(m); end if;
  if p_a < 0 or p_b < 0 or p_a >= m.board_size * m.board_size
     or p_b >= m.board_size * m.board_size
     or not (abs(p_a - p_b) = m.board_size
             or (abs(p_a - p_b) = 1 and p_a / m.board_size = p_b / m.board_size)) then
    raise exception 'Cells are not adjacent' using errcode = '22023';
  end if;
  board := m.board;
  board[p_a + 1] := m.board[p_b + 1]; board[p_b + 1] := m.board[p_a + 1];
  select gm.matched, gm.longest, gm.longest_group into matched, longest, grp
    from public.gem_matches(board, m.board_size) gm;
  if coalesce(array_length(matched, 1), 0) = 0 then
    raise exception 'Swap creates no match' using errcode = '22023';
  end if;
  select * into r from public.gem_resolve(board, m.board_size, p_b);
  m := public.gem_apply_action(m, v_user, 'swap', p_a, p_b, p_client_move_id,
    r.board, r.gained, r.blue_stars, r.extra_move, r.combo, true);
  return public.gem_match_json(m);
end;
$$;

create or replace function public.gemstorm_booster(
  p_match_id uuid, p_version bigint default null,
  p_client_move_id uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); m public.gemstorm_matches; done boolean; lm record;
  charge integer; target integer; cells integer[]; r record;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into lm
    from public.gem_lock_match(p_match_id, v_user, p_version, p_client_move_id);
  m := lm.m; done := lm.already_done;
  if done then return public.gem_match_json(m); end if;
  charge := case when v_user = m.player1 then m.charge1 else m.charge2 end;
  if charge < 6 then
    raise exception 'Booster not charged' using errcode = '22023';
  end if;
  -- Neon Vihar: clears every gem of the most common colour, no move cost.
  select public.gem_base(x) into target from unnest(m.board) x
    group by public.gem_base(x) order by count(*) desc limit 1;
  select array_agg(i - 1) into cells from generate_series(1, array_length(m.board, 1)) i
    where public.gem_base(m.board[i]) = target;
  update public.gemstorm_matches set
    charge1 = case when v_user = player1 then 0 else charge1 end,
    charge2 = case when v_user = player2 then 0 else charge2 end
    where id = m.id returning * into m;
  select * into r from public.gem_clear(m.board, m.board_size, cells);
  m := public.gem_apply_action(m, v_user, 'booster', null, null,
    p_client_move_id, r.board, r.gained, r.blue_stars, r.extra_move, r.combo, false);
  return public.gem_match_json(m);
end;
$$;

create or replace function public.gemstorm_hammer(
  p_match_id uuid, p_cell integer, p_version bigint default null,
  p_client_move_id uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); m public.gemstorm_matches; done boolean; lm record;
  ready boolean; r record;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into lm
    from public.gem_lock_match(p_match_id, v_user, p_version, p_client_move_id);
  m := lm.m; done := lm.already_done;
  if done then return public.gem_match_json(m); end if;
  ready := case when v_user = m.player1 then m.hammer1 else m.hammer2 end;
  if not ready then raise exception 'Hammer perk already used' using errcode = '22023'; end if;
  if p_cell < 0 or p_cell >= m.board_size * m.board_size then
    raise exception 'Invalid cell' using errcode = '22023';
  end if;
  update public.gemstorm_matches set
    hammer1 = case when v_user = player1 then false else hammer1 end,
    hammer2 = case when v_user = player2 then false else hammer2 end
    where id = m.id returning * into m;
  select * into r from public.gem_clear(m.board, m.board_size, array[p_cell]);
  m := public.gem_apply_action(m, v_user, 'hammer', p_cell, null,
    p_client_move_id, r.board, r.gained, r.blue_stars, r.extra_move, r.combo, false);
  return public.gem_match_json(m);
end;
$$;

create or replace function public.gemstorm_shuffle(
  p_match_id uuid, p_version bigint default null,
  p_client_move_id uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); m public.gemstorm_matches; done boolean; lm record; ready boolean;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into lm
    from public.gem_lock_match(p_match_id, v_user, p_version, p_client_move_id);
  m := lm.m; done := lm.already_done;
  if done then return public.gem_match_json(m); end if;
  ready := case when v_user = m.player1 then m.shuffle1 else m.shuffle2 end;
  if not ready then raise exception 'Shuffle perk already used' using errcode = '22023'; end if;
  update public.gemstorm_matches set
    shuffle1 = case when v_user = player1 then false else shuffle1 end,
    shuffle2 = case when v_user = player2 then false else shuffle2 end
    where id = m.id returning * into m;
  m := public.gem_apply_action(m, v_user, 'shuffle', null, null,
    p_client_move_id, public.gem_shuffle(m.board, m.board_size),
    0, 0, false, 0, false);
  return public.gem_match_json(m);
end;
$$;

create or replace function public.gemstorm_forfeit(p_match_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); m public.gemstorm_matches; other uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into m from public.gemstorm_matches where id = p_match_id for update;
  if m.id is null then raise exception 'Match not found' using errcode = '22023'; end if;
  if v_user not in (m.player1, m.player2) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  if m.status <> 'active' then return public.gem_match_json(m); end if;
  other := case when v_user = m.player1 then m.player2 else m.player1 end;
  insert into public.gemstorm_moves(match_id, user_id, move_no, action, board_after)
    values (m.id, v_user, m.version, 'forfeit', m.board)
    on conflict (match_id, move_no) do nothing;
  m := public.gem_settle(m, other, 'forfeit');
  return public.gem_match_json(m);
end;
$$;

-- Waiting player claims the opponent's expired turn.
create or replace function public.gemstorm_claim_timeout(p_match_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); m public.gemstorm_matches;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into m from public.gemstorm_matches where id = p_match_id for update;
  if m.id is null then raise exception 'Match not found' using errcode = '22023'; end if;
  if v_user not in (m.player1, m.player2) then
    raise exception 'Not a participant' using errcode = '42501';
  end if;
  m := public.gem_apply_timeout(m);
  return public.gem_match_json(m);
end;
$$;

-- Internal helpers stay server-only.
revoke all on function public.vc_ensure_wallet(uuid) from public, anon, authenticated;
revoke all on function public.vc_apply(uuid,bigint,text,uuid,text) from public, anon, authenticated;
revoke all on function public.gem_base(integer) from public, anon, authenticated;
revoke all on function public.gem_matches(integer[],integer) from public, anon, authenticated;
revoke all on function public.gem_has_move(integer[],integer) from public, anon, authenticated;
revoke all on function public.gem_gen_board(integer) from public, anon, authenticated;
revoke all on function public.gem_collapse(integer[],integer[],integer) from public, anon, authenticated;
revoke all on function public.gem_resolve(integer[],integer,integer) from public, anon, authenticated;
revoke all on function public.gem_shuffle(integer[],integer) from public, anon, authenticated;
revoke all on function public.gem_clear(integer[],integer,integer[]) from public, anon, authenticated;
revoke all on function public.gem_match_json(public.gemstorm_matches) from public, anon, authenticated;
revoke all on function public.gem_settle(public.gemstorm_matches,uuid,text) from public, anon, authenticated;
revoke all on function public.gem_advance(public.gemstorm_matches) from public, anon, authenticated;
revoke all on function public.gem_apply_timeout(public.gemstorm_matches) from public, anon, authenticated;
revoke all on function public.gem_lock_match(uuid,uuid,bigint,uuid) from public, anon, authenticated;
revoke all on function public.gem_apply_action(public.gemstorm_matches,uuid,text,integer,integer,uuid,integer[],bigint,integer,boolean,integer,boolean) from public, anon, authenticated;

revoke all on function public.vorqyne_coin_balance() from public, anon;
revoke all on function public.gemstorm_join_queue(bigint,integer) from public, anon;
revoke all on function public.gemstorm_cancel_queue() from public, anon;
revoke all on function public.gemstorm_get_match(uuid) from public, anon;
revoke all on function public.gemstorm_move(uuid,integer,integer,bigint,uuid) from public, anon;
revoke all on function public.gemstorm_booster(uuid,bigint,uuid) from public, anon;
revoke all on function public.gemstorm_hammer(uuid,integer,bigint,uuid) from public, anon;
revoke all on function public.gemstorm_shuffle(uuid,bigint,uuid) from public, anon;
revoke all on function public.gemstorm_forfeit(uuid) from public, anon;
revoke all on function public.gemstorm_claim_timeout(uuid) from public, anon;

grant execute on function public.vorqyne_coin_balance() to authenticated;
grant execute on function public.gemstorm_join_queue(bigint,integer) to authenticated;
grant execute on function public.gemstorm_cancel_queue() to authenticated;
grant execute on function public.gemstorm_get_match(uuid) to authenticated;
grant execute on function public.gemstorm_move(uuid,integer,integer,bigint,uuid) to authenticated;
grant execute on function public.gemstorm_booster(uuid,bigint,uuid) to authenticated;
grant execute on function public.gemstorm_hammer(uuid,integer,bigint,uuid) to authenticated;
grant execute on function public.gemstorm_shuffle(uuid,bigint,uuid) to authenticated;
grant execute on function public.gemstorm_forfeit(uuid) to authenticated;
grant execute on function public.gemstorm_claim_timeout(uuid) to authenticated;
