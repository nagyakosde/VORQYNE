import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Ákos 2026-12-30: Gemini dizájnrendszer mindenhol — sötét kozmikus
// háttér, cián-magenta-lila neon, prémium arany fő gombok, üvegkártyák.
// A szárnyas V logó eredeti fájlja változatlan.
test('Gemini palette is the app theme', () => {
  const theme = fs.readFileSync('theme.ts', 'utf8') + fs.readFileSync('lib/vorqyneTokens.ts', 'utf8') + fs.readFileSync('lib/tokens.ts', 'utf8');
  for (const c of ['#070B19', '#0D1326', '#22D3EE', '#EC4899', '#9D4EDD', '#F59E0B', '#F59E0B', 'rgba(13, 19, 38, 0.72)']) {
    assert.ok(theme.includes(c), c);
  }
  const nav = fs.readFileSync('components/PrimaryNav.tsx', 'utf8');
  assert.ok(nav.includes('TOKENS.gradients.neon') && nav.includes('#F59E0B'));
  const avatar = fs.readFileSync('components/VorqiAvatar.tsx', 'utf8');
  assert.ok(avatar.includes('#22D3EE') && avatar.includes('#EC4899'));
});
