import { supabase } from '../supabase';

// VORQYNE GEMSTORM online duel client.
// Server-authoritative: the client only sends intents + the match version it
// saw. Board, scoring, turns, stake escrow and payout are decided by the
// Supabase RPCs in supabase/migrations/202612180002_gemstorm_online_duel.sql,
// updated by 202612200001_gemstorm_two_player_random.sql (prepared locally,
// NOT run yet - needs Ákos approval): exactly 2 real players per duel, no
// bot, random pairing from the waiting queue, many parallel duels, no stake,
// 5 rounds, winner gets a fixed 10 VORQYNE COIN.
// VORQYNE COIN has no monetary value and is not redeemable for cash; the
// LIVE gift COIN system is separate and untouched.

export type GemstormMatch = {
  id: string;
  status: 'active' | 'finished';
  stake: number;
  board_size: number;
  board: number[];
  player1: string;
  player2: string;
  player1_name: string | null;
  player2_name: string | null;
  player1_avatar_url: string | null;
  player2_avatar_url: string | null;
  player1_frame_id: string | null;
  player2_frame_id: string | null;
  current_turn: string;
  round: number;
  moves_left: number;
  turn_deadline: string;
  score1: number;
  score2: number;
  charge1: number;
  charge2: number;
  hammer1: boolean;
  hammer2: boolean;
  shuffle1: boolean;
  shuffle2: boolean;
  winner: string | null;
  finish_reason: 'score' | 'draw' | 'forfeit' | 'timeout' | null;
  version: number;
};

export type GemstormQueueResult =
  | { status: 'waiting'; stake: number; board_size: number }
  | { status: 'matched'; match: GemstormMatch };

function clientMoveId(): string {
  // Idempotency key so a retried tap / network retry cannot double-apply.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export function vorqyneCoinBalance() {
  return rpc<{ balance: number; escrowed: number; monetary_value: false }>(
    'vorqyne_coin_balance',
  );
}

export function gemstormJoinQueue(stake = 0, boardSize = 8) {
  return rpc<GemstormQueueResult>('gemstorm_join_queue', {
    p_stake: stake,
    p_board_size: boardSize,
  });
}

export function gemstormCancelQueue() {
  return rpc<boolean>('gemstorm_cancel_queue');
}

export function gemstormGetMatch(matchId: string) {
  return rpc<GemstormMatch>('gemstorm_get_match', { p_match_id: matchId });
}

export function gemstormMove(match: GemstormMatch, a: number, b: number) {
  return rpc<GemstormMatch>('gemstorm_move', {
    p_match_id: match.id,
    p_a: a,
    p_b: b,
    p_version: match.version,
    p_client_move_id: clientMoveId(),
  });
}

export function gemstormBooster(match: GemstormMatch) {
  return rpc<GemstormMatch>('gemstorm_booster', {
    p_match_id: match.id,
    p_version: match.version,
    p_client_move_id: clientMoveId(),
  });
}

export function gemstormHammer(match: GemstormMatch, cell: number) {
  return rpc<GemstormMatch>('gemstorm_hammer', {
    p_match_id: match.id,
    p_cell: cell,
    p_version: match.version,
    p_client_move_id: clientMoveId(),
  });
}

export function gemstormShuffle(match: GemstormMatch) {
  return rpc<GemstormMatch>('gemstorm_shuffle', {
    p_match_id: match.id,
    p_version: match.version,
    p_client_move_id: clientMoveId(),
  });
}

export function gemstormUseBooster(
  match: GemstormMatch,
  booster: 'hammer' | 'shuffle' | 'storm' | 'extra_move' | 'extra_time',
  cell?: number,
) {
  return rpc<GemstormMatch>('gemstorm_use_booster', {
    p_match_id: match.id,
    p_booster: booster,
    p_cell: cell ?? null,
    p_version: match.version,
    p_client_move_id: clientMoveId(),
  });
}

export function gemstormBuyBooster(booster: string) {
  return rpc<{ balance: number; booster: string; quantity: number; price: number }>(
    'gemstorm_buy_booster',
    { p_booster: booster },
  );
}

export function gemstormForfeit(matchId: string) {
  return rpc<GemstormMatch>('gemstorm_forfeit', { p_match_id: matchId });
}

export function gemstormClaimTimeout(matchId: string) {
  return rpc<GemstormMatch>('gemstorm_claim_timeout', { p_match_id: matchId });
}

// Live opponent updates. Returns an unsubscribe function.
export function subscribeGemstormMatch(
  matchId: string,
  onMatch: (match: GemstormMatch) => void,
): () => void {
  const channel = supabase
    .channel(`gemstorm-${matchId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'gemstorm_matches',
        filter: `id=eq.${matchId}`,
      },
      () => {
        // Re-fetch through the RPC so timeouts are applied server-side and
        // the payload shape matches every other response.
        gemstormGetMatch(matchId).then(onMatch).catch(() => {});
      },
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// While waiting, the client re-calls join (idempotent heartbeat): the server
// randomly pairs the caller with one waiting player; if nobody is waiting,
// the caller stays queued and the game does NOT start alone. There is no
// bot fallback. Many 2-player duels run in parallel.
export async function gemstormWaitForMatch(
  stake = 0,
  boardSize = 8,
  timeoutMs = 5 * 60 * 1000,
  isCancelled?: () => boolean,
): Promise<GemstormMatch> {
  const started = Date.now();
  for (;;) {
    if (isCancelled?.()) {
      await gemstormCancelQueue().catch(() => {});
      throw new Error('Várakozás megszakítva.');
    }
    const result = await gemstormJoinQueue(stake, boardSize);
    if (result.status === 'matched') return result.match;
    if (Date.now() - started > timeoutMs) {
      await gemstormCancelQueue().catch(() => {});
      throw new Error('Nem találtunk ellenfelet, próbáld újra.');
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}
