import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const games=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
const engine=fs.readFileSync(new URL('./lib/match3Engine.ts',import.meta.url),'utf8');
const explore=fs.readFileSync(new URL('./explore.tsx',import.meta.url),'utf8');
test('explore games banner opens games',()=>{
 assert.ok(explore.includes("router.push('/games'"));
 assert.ok(explore.includes('gamesBannerArtwork'));
});
test('games menu keeps only GEMSTORM',()=>{
 const cards=games.slice(games.indexOf('const gameCards'),games.indexOf('] as const;',games.indexOf('const gameCards')));
 assert.ok(cards.includes("id: 'gemstorm'"));
 for(const id of ['futam','reakcio','kviz','koppintas','memoria','erme-kocka']) assert.ok(!cards.includes(`id: '${id}'`),id);
 assert.ok(games.includes('gemstormCardArtwork'));
 assert.ok(games.includes('Párbaj megnyitása'));
 assert.ok(games.includes('Egyetlen játék, prémium szinten.'));
});
test('gemstorm rebuilt on free open-source match3 engine old plate deleted',()=>{
 for(const text of ['MIT','gem3match-dev/match3-canvas-engine','hugeen/Match3','createBoard','findMatchGroups','possibleMoves','trySwap','bestMove','largestConnectedGroup']) assert.ok(engine.includes(text),text);
 assert.ok(games.includes("from './lib/match3Engine'"));
 assert.ok(!fs.existsSync(new URL('./components/GemstormScreenArtwork.ts',import.meta.url)));
 assert.doesNotMatch(games,/gemstormScreenArtwork|Látványterv rétegelve|plateH|plateTop/);
 assert.doesNotMatch(games,/VORQYNE Match|VORQYNE COIN TÉT/);
});
test('gemstorm illustration layout single live layer no duplication',()=>{
 for(const text of ['BrandMark size={46}','GEMSTORM 💎','⚔ PÁRBAJ','HÁTRA VAN','GYŐZTES JUTALMA','GYŐZTES · VESZTES','Saját profilkép helye','Ellenfél profilkép helye','AvatarWithFrame size={56}','előre nincs keret beállítva sehova','SOROZAT','SZINT','CÉL','LÉPÉS','JUTALOM','Szuper kombó!','BOOSTER BOLT','paddingBottom: 104','<PrimaryNav />']) assert.ok(games.includes(text),text);
 assert.equal((games.match(/<PrimaryNav \/>/g)||[]).length,2); // menu + game, one per screen
 assert.equal((games.match(/GEMSTORM párbaj indítása/g)||[]).length,1);
});
test('gemstorm mechanics no stake winner loser bot connected only',()=>{
 for(const text of ['MATCH_ROUNDS = 4','MATCH_MOVES_PER_TURN = 2','MATCH_TURN_SECONDS = 30','MATCH_WINNER_REWARD = 6','nincs tét, csak győztes és vesztes','Neon Bot lép','largestConnectedGroup(board)','legnagyobb összefüggő csoport','superCombo','hurryUp','Fireworks','Te nyertél!']) assert.ok(games.includes(text),text);
 assert.ok(engine.includes('ÖSSZEFÜGGŐ'));
 assert.ok(engine.includes('összefüggés nélküli'));
});
test('gemstorm booster shop winner earns coin',()=>{
 for(const text of ['BOOSTER_SHOP','buyBooster','useInventoryBooster','Készlet:','győztes 6 VORQYNE COIN-t nyer','Extra lépés','+15 másodperc','Neon Vihar töltés','Kalapács','Keverés']) assert.ok(games.includes(text),text);
});
