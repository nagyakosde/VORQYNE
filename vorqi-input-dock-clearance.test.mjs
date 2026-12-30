import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Ákos S23 (2026-12-30): a VORQI AI segéd képernyőn az alsó dokk
// belógott a beviteli sávba (Hangminta, mező, hullám gomb), mert a
// rögzített 92px alsó távolság nem számolt a rendszer alsó sávjával
// (insets.bottom), amitől a dokk magasabban ül.
const vorqi = readFileSync(new URL('./vorqi.tsx', import.meta.url), 'utf8');
const nav = readFileSync(new URL('./components/PrimaryNav.tsx', import.meta.url), 'utf8');

test('dock geometry the clearance is based on', () => {
  assert.match(nav, /const bottom = Math\.max\(14, insets\.bottom \+ 6\)/);
  assert.match(nav, /height: 64/);
});

test('input bar sits fully above the dock', () => {
  assert.match(
    vorqi,
    /paddingBottom: keyboardHeight > 0 \? Math\.max\(10, insets\.bottom \+ 6\) : Math\.max\(14, insets\.bottom \+ 6\) \+ 64 \+ 12/,
  );
  assert.doesNotMatch(vorqi, /: 92 \}/);
});

test('dock hides while keyboard is open so input stays visible', () => {
  assert.match(vorqi, /\{keyboardHeight === 0 \? <PrimaryNav \/> : null\}/);
  assert.match(vorqi, /<KeyboardSafeView>/);
});
