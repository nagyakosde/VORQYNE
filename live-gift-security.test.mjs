import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("./supabase/migrations/202612100001_validate_live_gift_receiver.sql", import.meta.url),
  "utf8"
);

test("LIVE gifts require an active session", () => {
  assert.match(migration, /status = 'live'/);
  assert.match(migration, /LIVE session is not active/);
});

test("LIVE gift recipient must be the session host", () => {
  assert.match(migration, /v_live_host <> p_receiver_id/);
  assert.match(migration, /LIVE gift receiver must be the session host/);
});

test("gift quantity and COIN transfer stay server validated and atomic", () => {
  assert.match(migration, /p_quantity not between 1 and 100/);
  assert.match(migration, /v_total := v_cost \* p_quantity/);
  assert.match(migration, /for update/);
  assert.match(migration, /Insufficient COIN balance/);
});
