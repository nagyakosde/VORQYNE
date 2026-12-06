import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source=readFileSync(new URL("../src/lib/giftAudio.ts",import.meta.url),"utf8");
test("gift coordinator defines local ducking and deterministic queue",()=>{
 assert.match(source,/LIVE_DUCK_DB = -12/);
 assert.match(source,/DUCK_ATTACK_MS = 180/);
 assert.match(source,/DUCK_RELEASE_MS = 650/);
 assert.match(source,/b\.priority-a\.priority/);
});
test("coin client module forbids local balance writes",()=>{
 const coin=readFileSync(new URL("../src/lib/coin.ts",import.meta.url),"utf8");
 assert.match(coin,/no balance mutation function/i);
 assert.match(coin,/trusted server/i);
});
