import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OWNER_FRAME_ID, resolveAvatarFrameId } from './lib/ownerFrame.js';

// Ákos kérése (2026-12-31): az OWNER keret (owner_neon_aura) a felhasználók
// számára látható keretválasztásban (keretbolt / Profil keretek lista) nem
// szerepelhet, legfeljebb olyan helyen, amit csak OWNER lát.

test('nyilvános keretkatalógusban nincs OWNER keret', () => {
  const frames = readFileSync(new URL('./frames.tsx', import.meta.url), 'utf8');
  const catalog = frames.match(/const FRAMES=\[([\s\S]*?)\];/);
  assert.ok(catalog, 'FRAMES katalógus megtalálható');
  assert.ok(!catalog[1].includes(OWNER_FRAME_ID), 'owner_neon_aura nincs a katalógusban');
  assert.ok(!catalog[1].includes('OWNER'), 'OWNER bejegyzés nincs a katalógusban');
  for (const id of ['basic1', 'basic2', 'mid1', 'mid2', 'adv1', 'adv2', 'prem1', 'prem2']) {
    assert.ok(catalog[1].includes(`id:'${id}'`), `nyilvános keret megmaradt: ${id}`);
  }
});

test('OWNER keret kártyája csak OWNER-nek (unlimited) jelenik meg a keretoldalon', () => {
  const frames = readFileSync(new URL('./frames.tsx', import.meta.url), 'utf8');
  const gate = frames.indexOf('{unlimited&&');
  const card = frames.indexOf('OWNER Neon Aura');
  assert.ok(gate >= 0, 'az OWNER szakasz unlimited feltételhez kötött');
  assert.ok(card > gate, 'az OWNER Neon Aura kártya az unlimited kapun belül van');
  assert.match(frames, /setUnlimited\(profile\?\.role==='owner'\)/);
});

test('keret artwork térképben nincs OWNER keret a nyilvános listához', () => {
  const index = readFileSync(new URL('./components/frame8/index.ts', import.meta.url), 'utf8');
  assert.ok(!index.includes(OWNER_FRAME_ID), 'frame8 térkép nem tartalmaz owner_neon_aura kulcsot');
});

test('viselés továbbra is csak role=owner esetén', () => {
  assert.equal(resolveAvatarFrameId('owner', 'prem1'), OWNER_FRAME_ID);
  assert.equal(resolveAvatarFrameId('owner', null), OWNER_FRAME_ID);
  assert.equal(resolveAvatarFrameId('user', OWNER_FRAME_ID), '');
  assert.equal(resolveAvatarFrameId(null, OWNER_FRAME_ID), '');
  assert.equal(resolveAvatarFrameId('user', 'prem1'), 'prem1');
});
