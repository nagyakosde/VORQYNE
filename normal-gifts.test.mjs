import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const catalog = read('./lib/normalGifts.ts');
const gifts = read('./gifts.tsx');
const artwork = read('./components/GiftArtwork.tsx');
const normalArtwork = read('./components/NormalGiftArtwork.ts');
const liveViewer = read('./live-viewer.tsx');
const migration = read('./supabase/migrations/202612260002_normal_live_gifts.sql');

const expected = [
  ['neon-rozsa', 'Neon Rózsa', 5],
  ['csillagpor-kave', 'Csillagpor Kávé', 10],
  ['holdfeny-lufi', 'Holdfény Lufi', 15],
  ['szivfeny', 'Szívfény', 20],
  ['tapsvihar', 'Tapsvihar', 25],
  ['konfetti-agyu', 'Konfetti Ágyú', 30],
  ['neon-mikrofon', 'Neon Mikrofon', 40],
  ['fenykorona', 'Fénykorona', 50],
];

test('8 normál ajándék jóváhagyott névvel és árral', () => {
  for (const [id, name, price] of expected) {
    assert.match(catalog, new RegExp(`id: '${id}', name: '${name}', coin_cost: ${price}`));
    assert.match(migration, new RegExp(`\\('${id}','${name}',`));
    assert.ok(normalArtwork.includes(`'${id}'`), id + ' artwork');
  }
});

test('Normál kategória és név/ár csak ajándék alatt', () => {
  assert.match(gifts, /label: 'Normál', key: 'basic'/);
  const card = gifts.slice(gifts.indexOf('<GiftArtwork id={g.id}'));
  assert.ok(card.indexOf('{g.name}') < card.indexOf('COIN</Text>'));
  assert.ok(!normalArtwork.includes('COIN'));
  for (const [, name] of expected) assert.ok(!normalArtwork.includes(name));
});

test('átlátszó statikus képelem, különleges animáció nélkül', () => {
  assert.match(normalArtwork, /data:image\/webp;base64,/);
  assert.match(artwork, /isNormal \|\| playerFailed/);
  assert.match(liveViewer, /info\.isAnimated \|\| isNormalGift\(giftName\)/);
});

test('ajándék csak LIVE-ban, meglévő küldés változatlan', () => {
  assert.match(gifts, /Ajándék csak LIVE adásban küldhető/);
  assert.match(liveViewer, /rpc\('send_gift', \{ p_receiver_id: session\.host_id, p_gift_id: selectedGift\.id, p_quantity: giftQuantity, p_live_session_id: session\.id \}\)/);
  assert.match(migration, /'basic'/);
});
