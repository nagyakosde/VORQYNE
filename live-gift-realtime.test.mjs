import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("./supabase/migrations/202612110001_live_gift_realtime.sql", import.meta.url),
  "utf8"
);
const viewer = readFileSync(new URL("./live-viewer.tsx", import.meta.url), "utf8");

test("active LIVE viewers have a read-only RLS path for gift events", () => {
  assert.match(migration, /for select\s+to authenticated/i);
  assert.match(migration, /s\.status = 'live'/);
  assert.match(migration, /gift_events\.live_session_id/);
});

test("gift_events is added to Supabase Realtime only once", () => {
  assert.match(migration, /pg_publication_tables/);
  assert.match(migration, /tablename = 'gift_events'/);
  assert.match(migration, /alter publication supabase_realtime add table public\.gift_events/i);
});

test("every LIVE viewer subscribes to gift inserts and deduplicates events", () => {
  assert.match(viewer, /table: 'gift_events'/);
  assert.match(viewer, /filter: 'live_session_id=eq\.' \+ sessionId/);
  assert.match(viewer, /seenGiftEventIds\.current\.has\(event\.id\)/);
  assert.match(viewer, /showGiftCelebration\(gift as Gift, event\.quantity, event\.id\)/);
});
