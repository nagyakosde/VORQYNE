import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Ákos S23 (2026-12-30): a VORQI AI segéd képernyőn az alsó dokk
// belógott a beviteli sávba (Hangminta, mező, hullám gomb), mert a
// rögzített 92px alsó távolság nem számolt a rendszer alsó sávjával
// (insets.bottom), amitől a dokk magasabban ül.
const vorqi = readFileSync(new URL('./vorqi.tsx', import.meta.url), 'utf8');
const nav = readFileSync(new URL('./components/PrimaryNav.tsx', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('./lib/tokens.ts', import.meta.url), 'utf8');

test('dock geometry the clearance is based on', () => {
  assert.match(nav, /const bottom = dockBottomOffset\(insets\.bottom\)/);
  assert.match(nav, /height: DOCK_HEIGHT/);
  assert.match(tokens, /dock: \{ margin: 16, height: 64/);
  assert.match(tokens, /return Math\.max\(14, insetsBottom \+ 6\)/);
  assert.match(tokens, /return DOCK_HEIGHT \+ dockBottomOffset\(insetsBottom\) \+ 16/);
});

test('input bar sits fully above the dock', () => {
  assert.match(
    vorqi,
    /paddingBottom: keyboardHeight > 0 \? Math\.max\(10, insets\.bottom \+ 6\) : dockClearance\(insets\.bottom\)/,
  );
  assert.doesNotMatch(vorqi, /: 92 \}/);
});

test('dock hides while keyboard is open so input stays visible', () => {
  assert.match(vorqi, /\{keyboardHeight === 0 \? <PrimaryNav \/> : null\}/);
  assert.match(vorqi, /<KeyboardSafeView>/);
});
