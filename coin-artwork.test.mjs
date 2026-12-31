import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("CoinMark renders the new VORQYNE COIN artwork everywhere it is used", () => {
  const brand = read("./Brand.tsx");
  assert.match(brand, /import \{ vorqyneCoinArtwork \} from '\.\/components\/VorqyneCoinArtwork';/);
  assert.match(brand, /export function CoinMark\(\{ size = 24 \}/);
  assert.match(brand, /<Image source=\{vorqyneCoinArtwork\}/);
  // The old code-drawn gold diamond coin is gone.
  assert.doesNotMatch(brand, /rotate: '45deg'/);
  assert.doesNotMatch(brand, /#F6BD43/);
});

test("coin artwork asset is the new winged-V coin webp", () => {
  assert.match(read("./components/VorqyneCoinArtwork.ts"), /export const vorqyneCoinArtwork=\{uri:'data:image\/webp;base64,/);
});

test("GEMSTORM coin icons use the same new coin artwork", () => {
  const games = read("./games.tsx");
  assert.match(games, /import \{ vorqyneCoinArtwork \} from '@\/components\/VorqyneCoinArtwork';/);
  assert.doesNotMatch(games, /from '@\/components\/GamesArtwork'/);
});
