import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SHOP_HELP_SECTIONS} from './lib/shopHelp.js';

const ids = SHOP_HELP_SECTIONS.map((s) => s.id);
assert.equal(new Set(ids).size, ids.length, 'unique section ids');
for (const id of ['status','production','shipping-time','carriers','shipping-cost','customs-vat','damaged','lost','size-remorse','wrong-address','returns-address','refund']) {
  assert.ok(ids.includes(id), `missing ${id}`);
}
const all = SHOP_HELP_SECTIONS.map((s) => `${s.title} ${s.body}`).join('\n');
for (const needle of ['2–5 munkanap','5–20 munkanap','30 nap','Gewerbe','csomagkövetési','rossz méret','engedély nélkül','vám']) {
  assert.ok(all.includes(needle), `missing fact: ${needle}`);
}
assert.ok(!/€\d|\$\d/.test(all), 'no invented shipping price');
const shop = fs.readFileSync(new URL('./shop.tsx', import.meta.url), 'utf8');
assert.ok(shop.includes('Súgó / Infó') && shop.includes('SHOP_HELP_SECTIONS'), 'shop wires help');
console.log('shop-help ok', ids.length);
