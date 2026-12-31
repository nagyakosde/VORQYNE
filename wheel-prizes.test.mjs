import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sql = read("./supabase/migrations/202612310001_wheel_new_prizes.sql");
const frames = read("./frames.tsx");

test("wheel odds: thresholds in the migration sum to exactly 100%", () => {
  const thresholds = [...sql.matchAll(/v_roll < (0\.\d+)/g)].map((m) => parseFloat(m[1]));
  assert.deepEqual(thresholds, [0.4, 0.6, 0.75, 0.83, 0.9, 0.96, 0.985]);
  const bands = [];
  let prev = 0;
  for (const t of thresholds) { bands.push(Math.round((t - prev) * 1000) / 10); prev = t; }
  bands.push(Math.round((1 - prev) * 1000) / 10);
  // 1 COIN, 2 COIN, 3 COIN, 5 COIN, surprise, Modern, Mystery, Premium
  assert.deepEqual(bands, [40, 20, 15, 8, 7, 6, 2.5, 1.5]);
  assert.equal(bands.reduce((a, b) => a + b, 0), 100);
});

test("every server prize type has a client segment and a landing angle", () => {
  const centerMatch = frames.match(/WHEEL_SEGMENT_CENTER=\{([^}]+)\}/);
  assert.ok(centerMatch, "WHEEL_SEGMENT_CENTER must exist in frames.tsx");
  const centers = Object.fromEntries(
    centerMatch[1].split(",").map((pair) => {
      const [k, v] = pair.split(":");
      return [k.trim(), parseFloat(v)];
    })
  );
  const serverSegments = [...sql.matchAll(/v_segment := '(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual(
    [...new Set(serverSegments)].sort(),
    ["coin1", "coin2", "coin3", "coin5", "modern", "mystery", "premium", "surprise"]
  );
  for (const seg of new Set(serverSegments)) {
    assert.equal(typeof centers[seg], "number", `client must know segment ${seg}`);
    assert.ok(centers[seg] >= 0 && centers[seg] < 360);
  }
  // Landing math: for every centre, three consecutive spins end with the
  // segment centre exactly under the top pointer.
  for (const [seg, center] of Object.entries(centers)) {
    let from = 0;
    for (let spin = 0; spin < 3; spin++) {
      const delta = ((360 - center) - (from % 360) + 360) % 360;
      const to = from + 1800 + delta;
      assert.equal((center + to) % 360, 0, `segment ${seg} must end under the pointer`);
      from = to % 360;
    }
  }
  // Client prefers the server-provided segment, with prize-type fallbacks.
  assert.match(frames, /data\?\.segment/);
  assert.match(frames, /prize_type==='mystery_frame'\)return WHEEL_SEGMENT_CENTER\.mystery/);
  assert.match(frames, /prize_type==='surprise'\)return WHEEL_SEGMENT_CENTER\.surprise/);
  assert.match(frames, /amount===2\)return WHEEL_SEGMENT_CENTER\.coin2/);
});

test("new prize types: surprise and mystery are decided on the server", () => {
  // wheel_spins log accepts the new prize types.
  assert.match(sql, /prize_type in \('coin','frame','duplicate_frame_coin','mystery_frame','surprise'\)/);
  // Surprise: 10 COIN or a free spin, rolled server-side.
  assert.match(sql, /v_surprise_kind := 'coin10'; v_amount := 10/);
  assert.match(sql, /v_surprise_kind := 'free_spin'; v_amount := 0; v_free_spin := true/);
  // Free spin must not restart the 24h cooldown.
  assert.match(sql, /if v_free_spin then[\s\S]*?v_next := now\(\);[\s\S]*?else[\s\S]*?update public\.wheel_state set last_spin_at=now\(\)/);
  // Mystery pool excludes Langorveny (prem1), which stays a direct premium prize.
  const pool = sql.match(/v_mystery_pool text\[\] := array\[([^\]]+)\]/);
  assert.ok(pool, "mystery pool must be defined");
  assert.doesNotMatch(pool[1], /'prem1'/);
  for (const id of ["basic1", "basic2", "mid1", "mid2", "adv1", "adv2", "prem2"]) {
    assert.match(pool[1], new RegExp(`'${id}'`));
  }
  assert.match(sql, /v_type := 'mystery_frame'; v_segment := 'mystery'/);
  assert.match(sql, /else v_frame := 'prem1'; v_type := 'frame'; v_segment := 'premium'; end if;/);
  // Server returns the fields the client displays.
  assert.match(sql, /'segment',v_segment,'surprise_kind',v_surprise_kind/);
});

test("duplicate frame handling: any rolled frame the user owns pays 5 COIN", () => {
  const mysteryAt = sql.indexOf("v_type := 'mystery_frame'");
  const duplicateAt = sql.indexOf("v_type := 'duplicate_frame_coin'; v_amount := 5;");
  assert.ok(mysteryAt > 0 && duplicateAt > mysteryAt, "duplicate check must run after the mystery roll too");
  assert.match(sql, /if v_frame is not null and exists\([\s\S]*?user_frames where user_id=v_user and frame_id=v_frame[\s\S]*?v_type := 'duplicate_frame_coin'; v_amount := 5;/);
  // Client shows the duplicate and mystery/surprise texts.
  assert.match(frames, /prize_type==='mystery_frame'/);
  assert.match(frames, /Mystery keret · \$\{frameName\}/);
  assert.match(frames, /surprise_kind==='free_spin'/);
  assert.match(frames, /már megvolt a keret/);
});
