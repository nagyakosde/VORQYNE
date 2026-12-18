import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const sql = readFileSync(
  new URL('./supabase/migrations/202612180002_gemstorm_online_duel.sql', import.meta.url),
  'utf8',
);
const client = readFileSync(new URL('./lib/gemstormOnline.ts', import.meta.url), 'utf8');

// Separate VORQYNE COIN ledger; LIVE gift COIN untouched.
assert.match(sql, /create table if not exists public\.vorqyne_coin_wallets/);
assert.match(sql, /create table if not exists public\.vorqyne_coin_transactions/);
assert.doesNotMatch(sql, /update public\.coin_wallets|insert into public\.coin_wallets/);
assert.match(sql, /no monetary value/);

// Matchmaking, shared board, turns, escrow, payout.
for (const rpc of [
  'gemstorm_join_queue', 'gemstorm_cancel_queue', 'gemstorm_get_match',
  'gemstorm_move', 'gemstorm_booster', 'gemstorm_hammer', 'gemstorm_shuffle',
  'gemstorm_forfeit', 'gemstorm_claim_timeout', 'vorqyne_coin_balance',
]) {
  assert.match(sql, new RegExp(`create or replace function public\\.${rpc}\\b`), rpc);
  assert.match(sql, new RegExp(`grant execute on function public\\.${rpc}\\b`), rpc);
}
assert.match(sql, /game_stake_escrow/);
assert.match(sql, /game_payout/);
assert.match(sql, /stake in \(1,3,5,10\)/);
assert.match(sql, /pg_advisory_xact_lock/);
assert.match(sql, /for update skip locked/);

// Anti-cheat: server validation, version guard, idempotency, read-only RLS.
assert.match(sql, /Swap creates no match/);
assert.match(sql, /Not your turn/);
assert.match(sql, /Stale match version/);
assert.match(sql, /client_move_id/);
assert.match(sql, /enable row level security/);
assert.doesNotMatch(sql, /grant (insert|update|delete) on public\.gemstorm_/);
assert.match(sql, /revoke all on function public\.gem_settle/);

// Migration approved and run by Ákos 2026-12-18; UI wiring checked in games.test.mjs.

// Client sends intents only, never scores or board state.
assert.match(client, /gemstorm_join_queue/);
assert.match(client, /p_client_move_id/);
assert.doesNotMatch(client, /p_(score|board|gained)\b/);

console.log('gemstorm-online static checks passed');
