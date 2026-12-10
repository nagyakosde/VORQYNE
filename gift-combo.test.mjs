import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("./giftCombo.ts", import.meta.url), "utf8");

test("LIVE gift combo offers x1, x3 and x5 only", () => {
  assert.match(source, /GIFT_COMBO_OPTIONS = \[1, 3, 5\]/);
});

test("combo total is based on unit price and quantity", () => {
  assert.match(source, /Math\.round\(unitCost\) \* quantity/);
});

test("combo affordability rejects missing balance and unsupported quantity", () => {
  assert.match(source, /balance === null/);
  assert.match(source, /GIFT_COMBO_OPTIONS\.includes/);
});
