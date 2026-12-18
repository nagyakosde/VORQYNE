import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const games=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
const explore=fs.readFileSync(new URL('./explore.tsx',import.meta.url),'utf8');
test('games page playable modes and honest multiplayer',()=>{
 for(const text of ['Reakció párbaj','VORQYNE Kvíz','Koppintás párbaj','Memória színek','Érme és kocka','bot ellen','nincs pénzbeli értéke','PrimaryNav','VORQYNE Futam','runnerFrames','Ugrás','Csúszás','mozgó lábakkal','VORQYNE GEMSTORM','findMatches','collapseBoard','tapGem','matchBotScore','MATCH_SIZES','MATCH_DEFAULT_SIZE = 8','useState(MATCH_DEFAULT_SIZE)','MATCH_ROUNDS = 4','MATCH_MOVES_PER_TURN = 2','MATCH_TURN_SECONDS = 30','MATCH_BOOSTER_CHARGE = 6','findPossibleMove','shuffleMatchBoard','AI tipp','extra lépést','közös tábla','botMatchTurn','useMatchBooster','Kalapács perk','Keverés perk','trófea','Speciális kő','kék ★','PÁRBAJ','VS','KÖRIDŐ','CÉL','LÉPÉS','JUTALOM','Szuper','Könnyű','Nehéz','kombó','gemstormGemArtwork','Prémium 3D kő','gemOptionsOpen','gemOpponent','Hányan játszanak?','Kivel játszol?','boardSide']) assert.ok(games.includes(text),text);
 assert.ok(!games.includes('borderWidth'));
});
test('explore games banner opens games',()=>{
 assert.ok(explore.includes("router.push('/games'"));
 assert.ok(explore.includes('gamesBannerArtwork'));
 assert.ok(!explore.includes('borderWidth'));
});
assert.doesNotMatch(games, /VORQYNE Match|Match Master|Match párbaj|VORQYNE PRISMA|PRISMA párbaj/);
test('games menu image cards open separate game pages',()=>{
 const artwork=fs.readFileSync(new URL('./components/GameCardArtwork.ts',import.meta.url),'utf8');
 for(const id of ['futam','gemstorm','reakcio','kviz','koppintas','memoria','erme-kocka']) {
  assert.ok(games.includes(`id: '${id}'`),id);
  assert.ok(games.includes(`selectedGame === '${id}'`),id);
 }
 for(const name of ['futamCardArtwork','gemstormCardArtwork','reakcioCardArtwork','kvizCardArtwork','koppintasCardArtwork','memoriaCardArtwork','ermeKockaCardArtwork']) {
  assert.ok(games.includes(name),name);
  assert.ok(artwork.includes(`export const ${name}`),name);
 }
 assert.ok(games.includes('router.push(`/games?game=${game.id}`'));
 assert.ok(games.includes('gameCards.map'));
 assert.ok(games.includes('Játék megnyitása'));
 assert.ok(games.includes('Vissza a játékokhoz'));
});

test('gemstorm online two-user duel wired with bot fallback',()=>{
 for(const text of ['gemstormJoinQueue','gemstormCancelQueue','subscribeGemstormMatch','gemstormMove','gemstormBooster','gemstormHammer','gemstormShuffle','gemstormForfeit','gemstormClaimTimeout','vorqyneCoinBalance','Online párbaj indítása','45 másodpercig nem találtunk online ellenfelet','bot ellen indul a párbaj','nincs szerveroldali tételszámolás','tét zárolva a szerveren','kétszeres tétet','Ellenfél keresése','Párbaj feladása','Gyakorlás bot ellen']) assert.ok(games.includes(text),text);
 assert.ok(!games.includes('jelenleg bot ellen játszhatsz'));
 assert.ok(!games.includes('Online ellenfél helyett jelenleg bot'));
});

test('gemstorm compact in-game controls',()=>{const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');assert.doesNotMatch(g,/Közös tábla, felváltva léptek/);assert.doesNotMatch(g,/BOOSTER ★/);assert.match(g,/MATCH_DEFAULT_SIZE = 8/);});

test('gemstorm fixed non-scrollable board-first screen',()=>{const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');const start=g.indexOf("if (selectedGame === 'gemstorm')");const end=g.indexOf('<ScrollView',start);const fixed=g.slice(start,end);assert.ok(start>0&&end>start);assert.doesNotMatch(fixed,/ScrollView/);assert.match(fixed,/matchBoard\.map/);assert.match(fixed,/Párbaj indítása/);});
