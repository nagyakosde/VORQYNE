import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Ákos S23 (2026-12-30): életkor-beállításnál a születési dátum
// év/hónap/nap oszlopai nem görgethetők, helyette a képernyő gördül.
// Ok: a beágyazott FlatList nestedScrollEnabled nélkül a szülő
// ScrollView-nak adta a mozdulatot Androidon, a lehúzás-gesztus
// capture fázisa pedig a képernyő tetején elvette a lefele húzást.
const picker = readFileSync(new URL('./components/BirthdatePicker.tsx', import.meta.url), 'utf8');
const pullRefresh = readFileSync(new URL('./components/PullRefresh.tsx', import.meta.url), 'utf8');

test('birthdate columns use nested scrolling inside the screen scroll view', () => {
  assert.match(picker, /nestedScrollEnabled=\{true\}/);
});

test('picker touch disables pull-to-refresh capture while choosing', () => {
  assert.match(picker, /onTouchStart=\{\(\)=>setNestedScrollTouchActive\(true\)\}/);
  assert.match(picker, /onTouchEnd=\{\(\)=>setNestedScrollTouchActive\(false\)\}/);
  assert.match(pullRefresh, /export function setNestedScrollTouchActive/);
  assert.match(pullRefresh, /!nestedScrollTouchActive && offsetY\.current <= 0\.5/);
});

test('slow drag without momentum still selects the centred value', () => {
  assert.match(picker, /onScrollEndDrag=/);
  assert.match(picker, /onMomentumScrollEnd=/);
});
