-- VORQYNE GEMSTORM: pontosan 2 valódi játékos párbajonként, bot nélkül,
-- random párosítás a várakozók közül, sok párhuzamos párbaj (Ákos, 2026-12-20).
--
-- ELŐKÉSZÍTVE, NEM FUTTATVA. Futtatáshoz Ákos külön jóváhagyása kell.
-- Előfeltétel: 202612180002_gemstorm_online_duel.sql táblái/függvényei.
-- Ez a migráció kiváltja a 202612180007 tét nélküli változatot (ott a
-- jutalom még 6 volt és a párosítás a legrégebbit választotta), és tartalmazza
-- a 202612180006 booster-készlet táblát is, hogy egy futtatással minden
-- szükséges rész a helyére kerüljön. A 006/007 külön futtatása ezután nem kell.
--
-- Skálázás elve ("nem egy WC"): nincs globális szoba és nincs hosszú
-- globális zár. Minden csatlakozó rövid tranzakcióban, FOR UPDATE SKIP
-- LOCKED-del foglal le EGY véletlen várakozót; ha nincs szabad várakozó,
-- beáll a sorba. Így 1000 egyidejű játékosból ~500 párhuzamos 2 fős párbaj
-- jön létre, egymást nem blokkolva. Egy játékos egyszerre csak egy sorban
-- (gemstorm_queue PK) és csak egy aktív meccsben lehet
-- (gemstorm_active_players PK) - harmadik résztvevő nem fér be.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Sor: szívverés + lejárat a beragadt várakozók ellen
-- ---------------------------------------------------------------------------
alter table public.gemstorm_queue
  add column if not exists last_seen_at timestamptz not null default now();
create index if not exists gemstorm_queue_waiting_idx
  on public.gemstorm_queue(board_size, expires_at);

-- Egy játékos = legfeljebb egy aktív meccs. A sor beszúrása a párosítással
-- egy tranzakcióban történik; ütközés esetén az egész párosítás visszagördül.
create table if not exists public.gemstorm_active_players (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  match_id uuid not null references public.gemstorm_matches(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.gemstorm_active_players enable row level security;
drop policy if exists "Read own active match row" on public.gemstorm_active_players;
create policy "Read own active match row" on public.gemstorm_active_players
  for select to authenticated using (auth.uid() = user_id);
grant select on public.gemstorm_active_players to authenticated;

-- Már futó aktív meccsek regisztrálása (ha voltak).
insert into public.gemstorm_active_players(user_id, match_id)
  select player1, id from public.gemstorm_matches where status = 'active'
  on conflict (user_id) do nothing;
insert into public.gemstorm_active_players(user_id, match_id)
  select player2, id from public.gemstorm_matches where status = 'active'
  on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- Szabályok: nincs tét (stake = 0), 5 forduló, 8x8 tábla, győztes 10 COIN
-- ---------------------------------------------------------------------------
do $$
declare c record;
begin
  for c in
    select conname, conrelid::regclass as tbl
    from pg_constraint
    where conrelid in ('public.gemstorm_queue'::regclass,
                       'public.gemstorm_matches'::regclass)
      and pg_get_constraintdef(oid) ilike '%stake in%'
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
  end loop;
end $$;
alter table public.gemstorm_queue
  drop constraint if exists gemstorm_queue_stake_check;
alter table public.gemstorm_queue
  add constraint gemstorm_queue_stake_check check (stake = 0);
alter table public.gemstorm_matches
  drop constraint if exists gemstorm_matches_stake_check;
alter table public.gemstorm_matches
  add constraint gemstorm_matches_stake_check check (stake = 0);
delete from public.gemstorm_queue where stake <> 0;

-- Fordulókorlát 4 -> 5.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.gemstorm_matches'::regclass
      and pg_get_constraintdef(oid) ilike '%round between 1 and 4%'
  loop
    execute format('alter table public.gemstorm_matches drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.gemstorm_matches
  drop constraint if exists gemstorm_matches_round_check;
alter table public.gemstorm_matches
  add constraint gemstorm_matches_round_check check (round between 1 and 5);

-- ---------------------------------------------------------------------------
-- Booster-készlet (a 202612180006 tartalma, idempotensen)
-- ---------------------------------------------------------------------------
create table if not exists public.gemstorm_booster_inventory (
  user_id uuid not null references public.profiles(id) on delete cascade,
  booster_id text not null check (booster_id in
    ('hammer','shuffle','storm','extra_move','extra_time')),
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, booster_id)
);
alter table public.gemstorm_booster_inventory enable row level security;
drop policy if exists "Read own booster inventory" on public.gemstorm_booster_inventory;
create policy "Read own booster inventory" on public.gemstorm_booster_inventory
  for select to authenticated using (auth.uid() = user_id);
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
  v_user uuid := auth.uid(); v_price bigint; v_balance bigint; v_qty integer;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  v_price := case p_booster
    when 'hammer' then 5 when 'shuffle' then 5 when 'extra_time' then 6
    when 'extra_move' then 8 when 'storm' then 10 else null end;
  if v_price is null then
    raise exception 'Unknown booster' using errcode = '22023';
  end if;
  perform public.vc_ensure_wallet(v_user);
  select balance into v_balance from public.vorqyne_coin_wallets
    where user_id = v_user for update;
  if v_balance < v_price then
    raise exception 'Insufficient VORQYNE COIN balance' using errcode = '22003';
  end if;
  update public.vorqyne_coin_wallets
    set balance = balance - v_price, updated_at = now()
    where user_id = v_user returning balance into v_balance;
  insert into public.vorqyne_coin_transactions
    (user_id, delta, balance_after, transaction_type, description)
    values (v_user, -v_price, v_balance, 'booster_purchase',
            'GEMSTORM booster: ' || p_booster);
  insert into public.gemstorm_booster_inventory(user_id, booster_id, quantity)
    values (v_user, p_booster, 1)
    on conflict (user_id, booster_id)
    do update set quantity = public.gemstorm_booster_inventory.quantity + 1,
                  updated_at = now()
    returning quantity into v_qty;
  return jsonb_build_object('balance', v_balance, 'booster', p_booster,
    'quantity', v_qty, 'price', v_price);
end $$;
revoke all on function public.gemstorm_buy_booster(text) from public, anon;
grant execute on function public.gemstorm_buy_booster(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Meccs JSON: név + profilkép + megvásárolt keret mindkét játékosról,
-- hogy a kliens automatikusan felismerje és kitegye őket (üres hely addig).
-- ---------------------------------------------------------------------------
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
    'player1_avatar_url', (select avatar_url from public.profiles
                           where id = p_match.player1),
    'player2_avatar_url', (select avatar_url from public.profiles
                           where id = p_match.player2),
    'player1_frame_id', (select frame_id from public.profiles
                         where id = p_match.player1),
    'player2_frame_id', (select frame_id from public.profiles
                         where id = p_match.player2),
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

-- ---------------------------------------------------------------------------
-- Elszámolás: nincs tét, nincs levonás. Győztes fix 10 VORQYNE COIN,
-- döntetlennél nincs coinmozgás. Az aktív-meccs regisztráció felszabadul,
-- így mindkét játékos újra csatlakozhat egy következő párbajhoz.
-- ---------------------------------------------------------------------------
create or replace function public.gem_settle(
  p_match public.gemstorm_matches, p_winner uuid, p_reason text)
returns public.gemstorm_matches
language plpgsql security definer set search_path = public as $$
declare
  m public.gemstorm_matches := p_match; loser uuid;
begin
  perform public.vc_ensure_wallet(m.player1);
  perform public.vc_ensure_wallet(m.player2);
  perform 1 from public.vorqyne_coin_wallets
    where user_id in (m.player1, m.player2) order by user_id for update;
  insert into public.gemstorm_stats(user_id) values (m.player1), (m.player2)
    on conflict (user_id) do nothing;

  if p_winner is null then
    update public.gemstorm_stats set draws = draws + 1, updated_at = now()
      where user_id in (m.player1, m.player2);
  else
    loser := case when p_winner = m.player1 then m.player2 else m.player1 end;
    -- Csak egyszer fizet: a hívó tartja a meccs sorzárát és a meccs aktív.
    perform public.vc_apply(p_winner, 10, 'game_payout', m.id,
      'VORQYNE GEMSTORM győzelem, fix 10 VORQYNE COIN tét nélkül');
    update public.gemstorm_stats
      set wins = wins + 1, trophies = trophies + 13, updated_at = now()
      where user_id = p_winner;
    update public.gemstorm_stats
      set losses = losses + 1, trophies = greatest(0, trophies - 5),
          updated_at = now()
      where user_id = loser;
  end if;

  delete from public.gemstorm_active_players where match_id = m.id;
  update public.gemstorm_matches
    set status = 'finished', winner = p_winner, finish_reason = p_reason,
        finished_at = now(), updated_at = now(), version = version + 1
    where id = m.id returning * into m;
  return m;
end;
$$;

-- Fordulóváltás: 5 forduló, aki több pontot szerez, az nyer.
create or replace function public.gem_advance(p_match public.gemstorm_matches)
returns public.gemstorm_matches
language plpgsql security definer set search_path = public as $$
declare m public.gemstorm_matches := p_match; other uuid;
begin
  other := case when m.current_turn = m.player1 then m.player2 else m.player1 end;
  if m.current_turn = m.player2 and m.round >= 5 then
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

-- ---------------------------------------------------------------------------
-- Neon Vihar: csak a legnagyobb ÖSSZEFÜGGŐ csoportot szedi be
-- (összefüggés nélküli, távoli azonos színű köveket nem).
-- ---------------------------------------------------------------------------
create or replace function public.gem_largest_connected(p_board integer[], p_size integer)
returns integer[] language plpgsql immutable as $$
declare
  seen boolean[] := array_fill(false, array[p_size * p_size]);
  best integer[] := '{}'; comp integer[]; stack integer[];
  i integer; cur integer; r integer; c integer; nb integer; color integer;
begin
  for i in 0 .. p_size * p_size - 1 loop
    if seen[i + 1] or p_board[i + 1] < 0 then continue; end if;
    color := public.gem_base(p_board[i + 1]);
    comp := '{}'; stack := array[i]; seen[i + 1] := true;
    while coalesce(array_length(stack, 1), 0) > 0 loop
      cur := stack[array_length(stack, 1)];
      stack := stack[1:array_length(stack, 1) - 1];
      comp := comp || cur;
      r := cur / p_size; c := cur % p_size;
      foreach nb in array array[
        case when r > 0 then cur - p_size else -1 end,
        case when r + 1 < p_size then cur + p_size else -1 end,
        case when c > 0 then cur - 1 else -1 end,
        case when c + 1 < p_size then cur + 1 else -1 end]
      loop
        if nb >= 0 and not seen[nb + 1]
           and public.gem_base(p_board[nb + 1]) = color then
          seen[nb + 1] := true; stack := stack || nb;
        end if;
      end loop;
    end loop;
    if coalesce(array_length(comp, 1), 0) > coalesce(array_length(best, 1), 0) then
      best := comp;
    end if;
  end loop;
  return best;
end;
$$;
revoke all on function public.gem_largest_connected(integer[],integer)
  from public, anon, authenticated;

create or replace function public.gemstorm_booster(
  p_match_id uuid, p_version bigint default null,
  p_client_move_id uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); m public.gemstorm_matches; done boolean; lm record;
  charge integer; cells integer[]; r record;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  select * into lm
    from public.gem_lock_match(p_match_id, v_user, p_version, p_client_move_id);
  m := lm.m; done := lm.already_done;
  if done then return public.gem_match_json(m); end if;
  charge := case when v_user = m.player1 then m.charge1 else m.charge2 end;
  if charge < 6 then
    raise exception 'Booster not charged' using errcode = '22023';
  end if;
  cells := public.gem_largest_connected(m.board, m.board_size);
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

-- ---------------------------------------------------------------------------
-- Készletből használt booster, szerveroldalon, atomikusan:
-- a készlet csak sikeres hatás esetén fogy, a tábla/pont/lépés/idő
-- mindkét játékosnál ugyanaz marad. Csak a soron lévő játékos használhatja.
-- ---------------------------------------------------------------------------
create or replace function public.gemstorm_use_booster(
  p_match_id uuid, p_booster text, p_cell integer default null,
  p_version bigint default null, p_client_move_id uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); m public.gemstorm_matches; done boolean; lm record;
  qty integer; r record;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_booster not in ('hammer','shuffle','storm','extra_move','extra_time') then
    raise exception 'Unknown booster' using errcode = '22023';
  end if;
  select * into lm
    from public.gem_lock_match(p_match_id, v_user, p_version, p_client_move_id);
  m := lm.m; done := lm.already_done;
  if done then return public.gem_match_json(m); end if;

  select quantity into qty from public.gemstorm_booster_inventory
    where user_id = v_user and booster_id = p_booster for update;
  if coalesce(qty, 0) < 1 then
    raise exception 'Booster not in inventory' using errcode = '22023';
  end if;
  if p_booster = 'hammer'
     and (p_cell is null or p_cell < 0 or p_cell >= m.board_size * m.board_size) then
    raise exception 'Invalid cell' using errcode = '22023';
  end if;

  update public.gemstorm_booster_inventory
    set quantity = quantity - 1, updated_at = now()
    where user_id = v_user and booster_id = p_booster;

  if p_booster = 'extra_time' then
    update public.gemstorm_matches
      set turn_deadline = turn_deadline + interval '15 seconds',
          updated_at = now(), version = version + 1
      where id = m.id returning * into m;
    insert into public.gemstorm_moves
      (match_id, user_id, client_move_id, move_no, action, board_after)
      values (m.id, v_user, p_client_move_id, m.version - 1, 'booster', m.board)
      on conflict (match_id, move_no) do nothing;
    return public.gem_match_json(m);
  end if;
  if p_booster = 'extra_move' then
    update public.gemstorm_matches
      set moves_left = moves_left + 1, updated_at = now(), version = version + 1
      where id = m.id returning * into m;
    insert into public.gemstorm_moves
      (match_id, user_id, client_move_id, move_no, action, board_after)
      values (m.id, v_user, p_client_move_id, m.version - 1, 'booster', m.board)
      on conflict (match_id, move_no) do nothing;
    return public.gem_match_json(m);
  end if;
  if p_booster = 'storm' then
    update public.gemstorm_matches set
      charge1 = case when v_user = player1 then 6 else charge1 end,
      charge2 = case when v_user = player2 then 6 else charge2 end,
      updated_at = now(), version = version + 1
      where id = m.id returning * into m;
    insert into public.gemstorm_moves
      (match_id, user_id, client_move_id, move_no, action, board_after)
      values (m.id, v_user, p_client_move_id, m.version - 1, 'booster', m.board)
      on conflict (match_id, move_no) do nothing;
    return public.gem_match_json(m);
  end if;
  if p_booster = 'shuffle' then
    m := public.gem_apply_action(m, v_user, 'shuffle', null, null,
      p_client_move_id, public.gem_shuffle(m.board, m.board_size),
      0, 0, false, 0, false);
    return public.gem_match_json(m);
  end if;
  -- hammer
  select * into r from public.gem_clear(m.board, m.board_size, array[p_cell]);
  m := public.gem_apply_action(m, v_user, 'hammer', p_cell, null,
    p_client_move_id, r.board, r.gained, r.blue_stars, r.extra_move, r.combo, false);
  return public.gem_match_json(m);
end;
$$;
revoke all on function public.gemstorm_use_booster(uuid,text,integer,bigint,uuid)
  from public, anon;
grant execute on function public.gemstorm_use_booster(uuid,text,integer,bigint,uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Csatlakozás / párosítás: random várakozó, atomikusan, globális zár nélkül.
-- Idempotens: várakozás közben a kliens újra hívja (szívverés), így a
-- lejárat frissül, és ha közben ketten is sorba álltak, a következő hívás
-- párosítja őket. Újracsatlakozáskor a futó aktív meccs jön vissza.
-- ---------------------------------------------------------------------------
create or replace function public.gemstorm_join_queue(
  p_stake bigint default 0, p_board_size integer default 8)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  opponent uuid; first_player uuid; second_player uuid;
  m public.gemstorm_matches;
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  -- Nincs tét: a kapott értéket figyelmen kívül hagyjuk, mindig 0.
  p_stake := 0;
  if p_board_size not in (7,8,9) then
    raise exception 'Invalid board size' using errcode = '22023';
  end if;
  perform public.vc_ensure_wallet(v_user);

  -- Újracsatlakozás: futó meccs esetén azt adjuk vissza, nem indul új.
  select mm.* into m
    from public.gemstorm_active_players ap
    join public.gemstorm_matches mm on mm.id = ap.match_id
    where ap.user_id = v_user and mm.status = 'active';
  if m.id is not null then
    delete from public.gemstorm_queue where user_id = v_user;
    return jsonb_build_object('status', 'matched', 'match', public.gem_match_json(m));
  end if;

  -- Lejárt várakozók takarítása (indexelt, rövid).
  delete from public.gemstorm_queue where expires_at <= now();

  -- Random várakozó lefoglalása. SKIP LOCKED: akit egy másik tranzakció
  -- éppen párosít, azt kihagyjuk, nem várunk rá - ezért futhat sok
  -- párosítás párhuzamosan, duplikáció nélkül.
  select q.user_id into opponent
    from public.gemstorm_queue q
    where q.board_size = p_board_size
      and q.user_id <> v_user
      and q.expires_at > now()
      and not exists (select 1 from public.gemstorm_active_players ap
                      where ap.user_id = q.user_id)
    order by random()
    limit 1
    for update of q skip locked;

  if opponent is null then
    -- Nincs szabad ellenfél: sorba állunk. A játék NEM indul el egyedül.
    insert into public.gemstorm_queue(user_id, stake, board_size, last_seen_at, expires_at)
      values (v_user, 0, p_board_size, now(), now() + interval '90 seconds')
      on conflict (user_id) do update
        set stake = 0, board_size = excluded.board_size,
            last_seen_at = now(), expires_at = now() + interval '90 seconds';
    return jsonb_build_object('status', 'waiting', 'stake', 0,
      'board_size', p_board_size);
  end if;

  perform public.vc_ensure_wallet(opponent);
  if random() < 0.5 then first_player := v_user; second_player := opponent;
  else first_player := opponent; second_player := v_user; end if;

  insert into public.gemstorm_matches
    (player1, player2, stake, board_size, board, current_turn)
    values (first_player, second_player, 0, p_board_size,
            public.gem_gen_board(p_board_size), first_player)
    returning * into m;

  -- Pontosan 2 résztvevő; ha bármelyikük közben másik meccsbe került,
  -- a PK ütközés az egész párosítást visszagördíti (nincs duplikáció).
  insert into public.gemstorm_active_players(user_id, match_id)
    values (v_user, m.id), (opponent, m.id);

  delete from public.gemstorm_queue where user_id in (v_user, opponent);
  return jsonb_build_object('status', 'matched', 'match', public.gem_match_json(m));
end;
$$;
revoke all on function public.gemstorm_join_queue(bigint,integer) from public, anon;
grant execute on function public.gemstorm_join_queue(bigint,integer) to authenticated;

-- Várakozás megszakítása / kilépés a sorból.
create or replace function public.gemstorm_cancel_queue()
returns boolean language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  delete from public.gemstorm_queue where user_id = v_user;
  return true;
end;
$$;
revoke all on function public.gemstorm_cancel_queue() from public, anon;
grant execute on function public.gemstorm_cancel_queue() to authenticated;

-- Belső függvények maradnak szerveroldalon.
revoke all on function public.gem_match_json(public.gemstorm_matches)
  from public, anon, authenticated;
revoke all on function public.gem_settle(public.gemstorm_matches,uuid,text)
  from public, anon, authenticated;
revoke all on function public.gem_advance(public.gemstorm_matches)
  from public, anon, authenticated;
