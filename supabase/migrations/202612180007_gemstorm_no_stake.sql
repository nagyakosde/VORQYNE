-- GEMSTORM: nincs tét, csak győztes és vesztes (Ákos döntése, 2026-12-18).
-- A stake oszlop 0 értéket kap, zárolás/levonás nincs; a győztes fix
-- 6 VORQYNE COIN jutalmat kap, amiből boostert vehet. Pénzbeli érték nincs.
-- Futtatáshoz Ákos jóváhagyása kell; addig az app bot fallbackra vált online helyett.

do $$
declare c record;
begin
  for c in
    select conname, conrelid::regclass as tbl
    from pg_constraint
    where conrelid in ('public.gemstorm_queue'::regclass, 'public.gemstorm_matches'::regclass)
      and pg_get_constraintdef(oid) ilike '%stake in (1, 3, 5, 10)%'
  loop
    execute format('alter table %s drop constraint %I', c.tbl, c.conname);
  end loop;
end $$;

alter table public.gemstorm_queue
  add constraint gemstorm_queue_stake_check check (stake in (0, 1, 3, 5, 10));
alter table public.gemstorm_matches
  add constraint gemstorm_matches_stake_check check (stake in (0, 1, 3, 5, 10));

-- Régi, tétre váró sorok törlése: új párbaj már csak tét nélkül indul.
delete from public.gemstorm_queue where stake <> 0;

create or replace function public.gemstorm_join_queue(
  p_stake bigint, p_board_size integer default 7)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  opponent uuid; first_player uuid; second_player uuid;
  m public.gemstorm_matches;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  -- Nincs tét: a kapott értéket figyelmen kívül hagyjuk, mindig 0.
  p_stake := 0;
  if p_board_size not in (7,8,9) then
    raise exception 'Invalid board size' using errcode = '22023';
  end if;
  perform public.vc_ensure_wallet(v_user);

  select * into m from public.gemstorm_matches
    where status = 'active' and v_user in (player1, player2)
    order by created_at desc limit 1;
  if m.id is not null then
    return jsonb_build_object('status', 'matched', 'match', public.gem_match_json(m));
  end if;

  perform pg_advisory_xact_lock(hashtext('gemstorm_queue_0_' || p_board_size));
  delete from public.gemstorm_queue where expires_at <= now();

  select user_id into opponent from public.gemstorm_queue
    where stake = 0 and board_size = p_board_size and user_id <> v_user
    order by created_at asc limit 1 for update skip locked;

  if opponent is null then
    insert into public.gemstorm_queue(user_id, stake, board_size)
      values (v_user, 0, p_board_size)
      on conflict (user_id) do update
        set stake = 0, board_size = excluded.board_size,
            created_at = now(), expires_at = now() + interval '5 minutes';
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

  delete from public.gemstorm_queue where user_id in (v_user, opponent);
  return jsonb_build_object('status', 'matched', 'match', public.gem_match_json(m));
end;
$$;

-- Elszámolás tét nélkül: győztes fix 6 VORQYNE COIN + 13 trófea,
-- vesztes -5 trófea, döntetlennél nincs mozgás. Levonás soha nincs.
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

  insert into public.gemstorm_stats(user_id) values (m.player1), (m.player2)
    on conflict (user_id) do nothing;

  if p_winner is null then
    update public.gemstorm_stats set draws = draws + 1, updated_at = now()
      where user_id in (m.player1, m.player2);
  else
    loser := case when p_winner = m.player1 then m.player2 else m.player1 end;
    perform public.vc_apply(p_winner, 6, 'game_payout', m.id,
      'VORQYNE GEMSTORM győzelem, fix jutalom tét nélkül');
    update public.gemstorm_stats
      set wins = wins + 1, trophies = trophies + 13, updated_at = now()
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
