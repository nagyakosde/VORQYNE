import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('Kai client module only uses publishable key config', () => {
  const src = read('./lib/kaiAgeCheck.ts');
  assert.match(src, /EXPO_PUBLIC_KAI_PUBLISHABLE_KEY/);
  assert.match(src, /kgp_test_/);
  assert.match(src, /kgp_live_/);
  assert.doesNotMatch(src, /KAI_SECRET_KEY\s*=/);
  assert.doesNotMatch(src, /kgs_(test|live)_[A-Za-z0-9]/);
});

test('registration uses Kai age check with declaration fallback', () => {
  const src = read('./register.tsx');
  assert.match(src, /kaiAgeCheck\(birthdate\)/);
  assert.match(src, /kaiStatusLabel\(\)/);
  assert.match(src, /age_check_provider/);
});

test('app config exposes only publishable key placeholder', () => {
  const src = read('./app.config.ts');
  assert.match(src, /kaiPublishableKey/);
  assert.doesNotMatch(src, /kgs_/);
});

test('secret key stays in backend edge function only', () => {
  const fn = read('./supabase/functions/kai-claim/index.ts');
  assert.match(fn, /Deno\.env\.get\('KAI_SECRET_KEY'\)/);
  // No secret value anywhere in client-facing source files.
  const skip = new Set(['node_modules', 'dist', '.expo', '.git']);
  const walk = (dir) => readdirSync(dir).flatMap((name) => {
    if (skip.has(name)) return [];
    const p = `${dir}/${name}`;
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const root = new URL('.', import.meta.url).pathname;
  for (const file of walk(root)) {
    if (!/\.(ts|tsx|js|json|example)$/.test(file)) continue;
    if (file.includes('/supabase/functions/')) continue;
    assert.doesNotMatch(readFileSync(file, 'utf8'), /kgs_(test|live)_[A-Za-z0-9]{8,}/, file);
  }
});

test('native Kai age gate wired on SDK58 branch', () => {
  const gate = read('./components/KaiAgeGate.tsx');
  assert.match(gate, /KidCoreProvider/);
  assert.match(gate, /KidAgeGate/);
  assert.match(gate, /KAI_PUBLISHABLE_KEY/);
  assert.doesNotMatch(gate, /kgs_(test|live)_[A-Za-z0-9]/);
  const reg = read('./register.tsx');
  assert.match(reg, /KaiAgeGateStep/);
  assert.match(reg, /kaiConfigured/);
  const appJson = read('./app.json');
  assert.match(appJson, /@k-id\/core-expo/);
  assert.match(appJson, /expo-secure-store/);
});
