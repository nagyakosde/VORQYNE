import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Ákos 2026-12-30: Gemini dizájnrendszer mindenhol — sötét kozmikus
// háttér, cián-magenta-lila neon, prémium arany fő gombok, üvegkártyák.
// A szárnyas V logó eredeti fájlja változatlan.
test('Gemini palette is the app theme', () => {
  const theme = fs.readFileSync('theme.ts', 'utf8');
  for (const c of ['#070914', '#0D1126', '#00E5FF', '#FF2E93', '#9D4EDD', '#F5C563', '#C6932C', 'rgba(20,24,48,0.72)']) {
    assert.ok(theme.includes(c), c);
  }
  const nav = fs.readFileSync('components/PrimaryNav.tsx', 'utf8');
  assert.ok(nav.includes('#00E5FF') && nav.includes('#FF2E93') && nav.includes('#F5C563'));
  const avatar = fs.readFileSync('components/VorqiAvatar.tsx', 'utf8');
  assert.ok(avatar.includes('#00E5FF') && avatar.includes('#FF2E93'));
});
