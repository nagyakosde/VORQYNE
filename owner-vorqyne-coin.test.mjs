import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const frames = readFileSync(new URL('./frames.tsx', import.meta.url), 'utf8');
const sql = readFileSync(new URL('./supabase/migrations/202612290003_owner_unlimited_vorqyne_coin.sql', import.meta.url), 'utf8');
test('OWNER végtelen VORQYNE COIN kijelzés keretoldalon', () => {
  assert.match(frames, /select\('frame_id,role'\)/);
  assert.match(frames, /setUnlimited\(profile\?\.role==='owner'\)/);
  assert.match(frames, /unlimited\?'∞'/);
  assert.match(frames, /OWNER ∞ VORQYNE COIN \(teszt, nem fogy\)/);
});
test('szerver: csak OWNER unlimited, vásárlásnál nem fogy', () => {
  assert.match(sql, /add column if not exists unlimited boolean/);
  assert.match(sql, /where role = 'owner'/);
  assert.match(sql, /if not v_unlimited and v_balance < v_price/);
  assert.match(sql, /if not v_unlimited and v_price > 0/);
  assert.match(sql, /vorqyne_coin_wallets_restore_unlimited/);
  assert.doesNotMatch(sql, /public\.coin_wallets/);
});
