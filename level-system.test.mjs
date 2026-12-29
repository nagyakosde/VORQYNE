import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
test('LV1-100 szintrendszer: csoportok, ajándék metrikák, OWNER szerkesztő', () => {
  const lib = read('lib/levelSystem.ts');
  for (const n of ['Újonc','Felfedező','Alkotó','Sztár','Legenda','VORQYNE Ikon']) assert.match(lib, new RegExp(n));
  assert.match(lib, /max:100/);
  for (const k of ['giftsSentCount','giftsSentValue','giftsReceivedCount','giftsReceivedValue','giftActiveDays','giftStreakDays','liveCount','uploads','shares']) assert.match(lib, new RegExp(k));
  const screen = read('leaderboard.tsx');
  assert.match(screen, /OWNER szint-szerkesztő/);
  assert.match(screen, /role === 'owner'/);
  assert.match(screen, /REQUIREMENT_LABELS/);
  assert.match(screen, /liveGateLevel/);
  assert.match(screen, /LevelBadge/);
  const badge = read('components/LevelBadge.tsx');
  assert.match(badge, /name="level-badge"/);
  assert.match(read('components/icons/registry.ts'), /'level-badge': LevelBadgeIcon/);
  assert.match(read('profile-menu.tsx'), /\/leaderboard/);
  const sql = read('supabase/migrations/202612290001_level_system_DRAFT.sql');
  assert.match(sql, /DRAFT/);
  assert.match(sql, /gifts_received_value/);
  assert.match(sql, /enable row level security/);
  assert.match(lib, /min:0/);
  for (const f of ['home.tsx','profile.tsx','comments.tsx','live.tsx','live-viewer.tsx','profile-menu.tsx','notifications.tsx']) assert.match(read(f), /<LevelBadge/, f);
});
test('XP-sáv csak profilban, Küldetések csak saját profilon', () => {
  const bar = read('components/XpBar.tsx');
  assert.match(bar, /ownProfile &&/);
  assert.match(bar, /Küldetések ›/);
  assert.match(bar, /SZINTEM/); assert.match(bar, /SZINTJE/);
  assert.match(read('lib/levelSystem.ts'), /xpProgress/);
  assert.match(read('profile.tsx'), /<XpBar xp=\{myXp\} ownProfile \/>/);
  assert.match(read('creator-profile.tsx'), /<XpBar xp=\{creatorXp\} ownProfile=\{isOwnProfile\} \/>/);
  for (const f of ['home.tsx','comments.tsx','live.tsx','notifications.tsx']) assert.doesNotMatch(read(f), /XpBar/, f);
});

test('XP-sáv buborék hatás, arany vonalkeret nélkül', () => {
  const bar = read('components/XpBar.tsx');
  assert.doesNotMatch(bar, /borderColor: '#B98A3E'/);
  assert.match(bar, /rgba\(190,230,255/);
  assert.match(bar, /rgba\(255,255,255,0\.55\)/);
});
