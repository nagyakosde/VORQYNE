import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFeatureFlag, VORQI_BG_ENABLED, VEYRA_FOTEL_ENABLED, featureDisabledResult } from './lib/featureFlags.js';

test('feature flag értelmezés: alapból engedélyezett, explicit ki kapcsol', () => {
  assert.equal(parseFeatureFlag(undefined), true);
  assert.equal(parseFeatureFlag(''), true);
  assert.equal(parseFeatureFlag('false'), false);
  assert.equal(parseFeatureFlag('0'), false);
  assert.equal(parseFeatureFlag('ki'), false);
  assert.equal(parseFeatureFlag('true'), true);
  assert.equal(parseFeatureFlag('ismeretlen', true), true);
  assert.equal(VORQI_BG_ENABLED, true);
  assert.equal(VEYRA_FOTEL_ENABLED, true);
});

test('kikapcsolt flag fail-closed eredményt ad üres listákkal', () => {
  const r = featureDisabledResult('veyra_fotel');
  assert.equal(r.ok, false); assert.equal(r.disabled, true);
  assert.deepEqual(r.messages, []); assert.deepEqual(r.decisions, []);
});

test('profilmenü és híd flag mögött van', () => {
  const menu = readFileSync(new URL('./profile-menu.tsx', import.meta.url), 'utf8');
  assert.ok(menu.includes('VEYRA_FOTEL_ENABLED ?'));
  assert.ok(menu.includes('VORQI_BG_ENABLED ?'));
  const bridge = readFileSync(new URL('./lib/vorqiVeyraBridge.js', import.meta.url), 'utf8');
  assert.ok((bridge.match(/if \(!VEYRA_FOTEL_ENABLED\)/g) || []).length >= 6);
});
