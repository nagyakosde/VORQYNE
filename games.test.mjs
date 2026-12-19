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
 assert.ok(fs.existsSync(new URL('./components/GemstormScreenArtwork.ts',import.meta.url)));
 assert.ok(games.includes('gemstormScreenArtwork'));
 assert.doesNotMatch(games,/plateH|plateTop/);
 assert.doesNotMatch(games,/VORQYNE Match|VORQYNE COIN TÉT/);
});
test('gemstorm illustration layout single live layer no duplication',()=>{
 for(const text of ['BrandMark size={40}','GEMSTORM 💎','⚔ PÁRBAJ','HÁTRA VAN','GYŐZTES JUTALMA','Saját profilkép helye','Ellenfél profilkép helye','AvatarWithFrame size={56}','előre nincs keret beállítva sehova','SOROZAT','SZINT','CÉL','LÉPÉS','JUTALOM','Szuper kombó!','BOOSTER BOLT','paddingBottom: 100','windowHeight - 520','előrajzolt karika nélkül','adjustsFontSizeToFit','<PrimaryNav />']) assert.ok(games.includes(text),text);
 assert.equal((games.match(/<PrimaryNav \/>/g)||[]).length,2); // menu + game, one per screen
 assert.equal((games.match(/GEMSTORM párbaj indítása/g)||[]).length,1);
});
test('gemstorm mechanics no stake winner loser bot connected only',()=>{
 for(const text of ['MATCH_ROUNDS = 5','MATCH_MOVES_PER_TURN = 2','MATCH_TURN_SECONDS = 30','MATCH_WINNER_REWARD = 10','aki több pontot szerez, az nyer','Neon Bot lép','largestConnectedGroup(board)','legnagyobb összefüggő csoport','superCombo','hurryUp','Fireworks','Te nyertél!']) assert.ok(games.includes(text),text);
 assert.ok(engine.includes('ÖSSZEFÜGGŐ'));
 assert.ok(engine.includes('összefüggés nélküli'));
});
test('gemstorm booster shop winner earns coin',()=>{
 for(const text of ['BOOSTER_SHOP','buyBooster','useInventoryBooster','Készlet:','győztes 10 VORQYNE COIN-t kap','Extra lépés','+15 másodperc','Neon Vihar töltés','Kalapács','Keverés']) assert.ok(games.includes(text),text);
});

test('gemstorm 5 rounds winner 10 coin no pre-drawn ring closing celebration',()=>{
 for(const text of ['MATCH_ROUNDS = 5','MATCH_WINNER_REWARD = 10','5 forduló','10 VORQYNE COIN','WinnerCelebration','GYŐZTES!','forduló után','Új párbaj','endOpen','setEndOpen(true)']) assert.ok(games.includes(text),text);
 assert.ok(!games.includes('GYŐZTES · VESZTES'));
 assert.ok(!games.includes('6 VORQYNE COIN'));
 assert.ok(!games.includes("borderColor: '#22D3EE', backgroundColor: '#071A33'")); // bot előrajzolt karika törölve
});
test('gemstorm purchased frame visible and lifelike winner backdrop',()=>{
 for(const text of ['gemstormWinnerArtwork','Animált kép réteg','csak a háttér mozog',"AsyncStorage.getItem('@vorqyne/frame-selected')",'useFocusEffect','megvásárolt/kiválasztott keretét','height: 98']) assert.ok(games.includes(text),text);
});
test('gemstorm auto-recognizes profile and frame, winner static, frame animation free',()=>{
 const avatar=fs.readFileSync(new URL('./components/AvatarWithFrame.tsx',import.meta.url),'utf8');
 for(const text of ['meRecognized','automatikusan felismeri','Előre feltöltött','felismerésig üres a fenntartott hely','A PÁRBAJ GYŐZTESE','A PÁRBAJ GYŐZTESE','mozdulatlanul állnak',"overflow: 'visible'",'recognized={meRecognized}']) assert.ok(games.includes(text),text);
 // a zárókép nem mozgatja a profilképet/keretet/gombokat
 assert.ok(!games.includes('coinPop'));
 assert.ok(!games.includes('enter.interpolate'));
 assert.ok(!games.includes('rays.interpolate'));
 // a keret saját animációja nincs gátolva
 assert.ok(avatar.includes('autoplay'));
 assert.ok(avatar.includes("overflow:'visible'"));
});

test('gemstorm winner animated image layer free data areas',()=>{
 const art=fs.readFileSync(new URL('./components/GemstormWinnerArtwork.ts',import.meta.url),'utf8');
 const a=fs.readFileSync(new URL('./components/GemstormWinnerArtworkA.ts',import.meta.url),'utf8');
 const b=fs.readFileSync(new URL('./components/GemstormWinnerArtworkB.ts',import.meta.url),'utf8');
 for(const text of ['data:image/webp;base64,','405x877','40 képkocka','profilkép+keret, név és','helye szabad','keret saját animációját nem gátolja']) assert.ok(art.includes(text),text);
 assert.ok(a.length>1000000 && b.length>1000000);
 assert.ok(games.includes('autoplay pointerEvents="none"'));
 assert.ok(!games.includes('CelebrationBackdrop'));
});
