import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OWNER_FRAME_ID, resolveAvatarFrameId, ownerFrameMetrics, ownerFrameColorAtAngle } from './lib/ownerFrame.js';

test('OWNER aktív slotjában új neon aura keret lép a régi helyére', () => {
  assert.equal(OWNER_FRAME_ID, 'owner_neon_aura');
  assert.equal(resolveAvatarFrameId('owner', 'prem1'), 'owner_neon_aura');
  assert.equal(resolveAvatarFrameId('owner', ''), 'owner_neon_aura');
  assert.equal(resolveAvatarFrameId('owner', null), 'owner_neon_aura');
});

test('nem-OWNER nem viselheti, többi keret változatlan', () => {
  assert.equal(resolveAvatarFrameId('user', 'owner_neon_aura'), '');
  assert.equal(resolveAvatarFrameId(null, 'owner_neon_aura'), '');
  assert.equal(resolveAvatarFrameId('user', 'prem1'), 'prem1');
  assert.equal(resolveAvatarFrameId('user', 'basic1'), 'basic1');
});

test('referenciakép színelhelyezése: bal magenta, fent lila, jobb kék, lent cián', () => {
  assert.equal(ownerFrameColorAtAngle(180), 'rgb(236,72,153)');
  assert.equal(ownerFrameColorAtAngle(270), 'rgb(139,92,246)');
  assert.equal(ownerFrameColorAtAngle(0), 'rgb(59,130,246)');
  assert.equal(ownerFrameColorAtAngle(90), 'rgb(34,211,238)');
  assert.equal(ownerFrameColorAtAngle(360), ownerFrameColorAtAngle(0));
});

test('méretek és animáció a spec szerint', () => {
  const profile = ownerFrameMetrics(104);
  assert.equal(profile.outerGlowPadding, 104 * 0.22);
  assert.ok(profile.ringStroke >= 2);
  assert.equal(profile.rotationMs, 12000);
  const compact = ownerFrameMetrics(44);
  assert.equal(compact.compact, true);
  assert.ok(compact.outerGlowPadding < 44 * 0.22);
});

test('komponens: videó animáció átlátszó háttérrel, pipa nincs beleégetve', () => {
  const src = readFileSync(new URL('./components/OwnerNeonAuraFrame.tsx', import.meta.url), 'utf8');
  assert.match(src, /autoplay=\{!reducedMotion\}/);
  assert.match(src, /backgroundColor: 'transparent'/);
  assert.match(src, /reduceMotion/);
  assert.doesNotMatch(src, /verified-check|#FFFFFF.*fill.*rect|backgroundColor:\s*'#fff/i);
  const avatar = readFileSync(new URL('./components/AvatarWithFrame.tsx', import.meta.url), 'utf8');
  assert.match(avatar, /OwnerNeonAuraFrame/);
  assert.match(avatar, /resolveAvatarFrameId/);
});

test('tényleges referencia artwork, nem kódból rajzolt gyűrű', () => {
  const src = readFileSync(new URL('./components/OwnerNeonAuraFrame.tsx', import.meta.url), 'utf8');
  assert.match(src, /ownerNeonAuraArtwork/);
  assert.doesNotMatch(src, /SegmentedRing|react-native-svg/);
  const art = readFileSync(new URL('./components/OwnerFrameArtwork.ts', import.meta.url), 'utf8');
  assert.match(art, /data:image\/webp;base64,/);
  assert.match(art, /OwnerFrameAnimPart0/);
  const part0 = readFileSync(new URL('./components/OwnerFrameAnimPart0.ts', import.meta.url), 'utf8');
  assert.match(part0, /UklGR/);
  assert.ok(part0.length > 400000);
});

test('Lángörvény érintetlen: prem1 mapping és ár változatlan', () => {
  const index = readFileSync(new URL('./components/frame8/index.ts', import.meta.url), 'utf8');
  assert.match(index, /prem1:framePrem1/);
  const frames = readFileSync(new URL('./frames.tsx', import.meta.url), 'utf8');
  assert.match(frames, /\{id:'prem1',group:'Prémium',name:'Lángörvény',price:5000/);
  assert.match(frames, /OWNER Neon Aura/);
});
