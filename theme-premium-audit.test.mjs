import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Ákos 2026-12-30: Gemini dizájnrendszer mindenhol — sötét kozmikus
// háttér, cián-magenta-lila neon, prémium arany fő gombok, üvegkártyák.
// A szárnyas V logó eredeti fájlja változatlan.
test('Gemini palette is the app theme', () => {
  const theme = fs.readFileSync('theme.ts', 'utf8') + fs.readFileSync('lib/vorqyneTokens.ts', 'utf8');
  for (const c of ['#070B19', '#0D1126', '#00FFFF', '#FF2A85', '#A855F7', '#F5C563', '#C6932C', 'rgba(15, 23, 42, 0.75)']) {
    assert.ok(theme.includes(c), c);
  }
  const nav = fs.readFileSync('components/PrimaryNav.tsx', 'utf8');
  assert.ok(nav.includes('#00FFFF') && nav.includes('#FF2A85') && nav.includes('#F5C563'));
  const avatar = fs.readFileSync('components/VorqiAvatar.tsx', 'utf8');
  assert.ok(avatar.includes('#00FFFF') && avatar.includes('#FF2A85'));
});
