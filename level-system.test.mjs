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
  assert.match(badge, /GROUP_ICON/);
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
  assert.match(read('profile.tsx'), /<XpBar xp=\{myXp\} ownProfile role=\{role\} \/>/);
  assert.match(read('creator-profile.tsx'), /<XpBar xp=\{creatorXp\} ownProfile=\{isOwnProfile\} role=\{profile\.role\} \/>/);
  for (const f of ['home.tsx','comments.tsx','live.tsx','notifications.tsx']) assert.doesNotMatch(read(f), /XpBar/, f);
});

test('XP-sáv buborék hatás, arany vonalkeret nélkül', () => {
  const bar = read('components/XpBar.tsx');
  assert.doesNotMatch(bar, /borderColor: '#B98A3E'/);
  assert.match(bar, /rgba\(190,230,255/);
  assert.match(bar, /rgba\(255,255,255,0\.55\)/);
});

test('prémium szintjelvények csoportonként, rétegelt modulokban, korona nélkül', () => {
  const tiers = [
    ['LevelUjoncIcon','level-ujonc'],['LevelFelfedezoIcon','level-felfedezo'],
    ['LevelAlkotoIcon','level-alkoto'],['LevelSztarIcon','level-sztar'],
    ['LevelLegendaIcon','level-legenda'],['LevelVorqyneIkonIcon','level-vorqyne-ikon'],
  ];
  const registry = read('components/icons/registry.ts');
  const badge = read('components/LevelBadge.tsx');
  for (const [comp, name] of tiers) {
    const src = read('components/icons/' + comp + '.tsx');
    assert.match(src, new RegExp('export function ' + comp));
    assert.match(src, /data:image\/webp;base64,/);
    assert.doesNotMatch(src, /from '\.\/[A-Z][A-Za-z]+Icon'/);
    assert.ok(registry.includes("from './" + comp + "'"), comp + ' registry import');
    assert.ok(registry.includes("'" + name + "': " + comp), name + ' registry név');
    assert.ok(badge.includes("'" + name + "'"), name + ' a LevelBadge-ben');
  }
  assert.doesNotMatch(badge, /name="level-badge"/);
});

test('OWNER-nek nincs szintje/XP jelvénye, csak OWNER jelzés', () => {
  assert.match(read('components/LevelBadge.tsx'), /if \(!role \|\| role === 'owner'\) return null/);
  assert.match(read('components/XpBar.tsx'), /if \(!role \|\| role === 'owner'\) return null/);
  assert.match(read('leaderboard.tsx'), /role !== 'owner'/);
  assert.match(read('leaderboard.tsx'), /p\.role !== 'owner'/);
  for (const f of ['home.tsx','profile.tsx','creator-profile.tsx','comments.tsx','live.tsx','profile-menu.tsx','notifications.tsx'])
    assert.match(read(f), /<LevelBadge[^>]*role=/, f);
});
