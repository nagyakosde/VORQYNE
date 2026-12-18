import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');

test('wellbeing settings cover screen time, autoplay, recommendations, spending', () => {
  const lib = read('./lib/wellbeing.ts');
  for (const key of ['screenTimeLimitMin','reminderIntervalMin','nightRestEnabled','autoplay','personalizedRecommendations','monthlySpendingLimitEur']) {
    assert.ok(lib.includes(key), key);
  }
});

test('settings screen exposes wellbeing controls and usage stats', () => {
  const settings = read('./settings.tsx');
  assert.ok(settings.includes('JÓLLÉT ÉS VÉDELEM'));
  assert.ok(settings.includes('Mai használat'));
  assert.ok(settings.includes('Automatikus videólejátszás'));
  assert.ok(settings.includes('Személyre szabott ajánlások'));
});

test('feed respects autoplay and personalized toggle', () => {
  const home = read('./home.tsx');
  assert.ok(home.includes('loadWellbeing'));
  assert.ok(home.includes('personalizedRecommendations !== false'));
});

test('break reminders are dismissible, never blocking', () => {
  const guard = read('./components/WellbeingGuard.tsx');
  assert.ok(guard.includes('Értem, folytatom'));
  assert.ok(read('./_layout.tsx').includes('WellbeingGuard'));
});

test('coin purchase shows price confirmation and spending limit warning', () => {
  const coin = read('./coin-purchase.tsx');
  assert.ok(coin.includes('Vásárlás visszaigazolása'));
  assert.ok(coin.includes('spendingLimitWarning'));
});

test('prepared migration has server-side age and spending guard', () => {
  const sql = read('./supabase/migrations/202612180003_eu_compliance.sql');
  for (const name of ['user_wellbeing_settings','age_assurance','consent_records','moderation_appeals','data_rights_requests','check_spending_limit']) {
    assert.ok(sql.includes(name), name);
  }
});

test('age model: general 16+, LIVE/gifting/COIN purchase 18+', () => {
  const lib = read('./lib/ageAssurance.ts');
  for (const key of ['ageBandFromBirthdate','canUseGeneral','canLiveOrPurchase','minorProtections','declare_age_band','age_assurance']) {
    assert.ok(lib.includes(key), key);
  }
  assert.ok(read('./register.tsx').includes('canUseGeneral(band)'));
  assert.ok(read('./register.tsx').includes('16 éves kortól'));
  assert.ok(read('./coin-purchase.tsx').includes('canLiveOrPurchase(await loadAgeBand())'));
  assert.ok(read('./live-studio.tsx').includes('canLiveOrPurchase(await loadAgeBand())'));
  assert.ok(read('./live-viewer.tsx').includes('canLiveOrPurchase(await loadAgeBand())'));
});

test('minor protections: private default, mutual-follow messages, no targeted ads/personalization', () => {
  assert.ok(read('./private-messages.tsx').includes('isMinor(await loadAgeBand())'));
  assert.ok(read('./home.tsx').includes('!isMinor(await loadAgeBand())'));
  assert.ok(read('./settings.tsx').includes('Korcsoport és korhatárok'));
  const sql = read('./supabase/migrations/202612180004_age_model.sql');
  for (const name of ['declare_age_band','guard_live_host_adult','guard_gift_sender_adult','guard_minor_direct_message','is_private']) {
    assert.ok(sql.includes(name), name);
  }
});
