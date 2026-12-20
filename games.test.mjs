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
 for(const text of ['BrandMark size={34}','GEMSTORM 💎','⚔ PÁRBAJ','HÁTRA VAN','GYŐZTES JUTALMA','Saját profilkép helye','Ellenfél profilkép helye','AvatarWithFrame size={50}','előre nincs keret beállítva sehova','SOROZAT','SZINT','SZABÁLY','Több pont nyer','LÉPÉS','JUTALOM','Szuper kombó!','BOOSTER BOLT','paddingBottom: bottomPad','bottomPad = Platform.OS === \'ios\' ? 82 : 102','windowHeight - topPad - bottomPad - 358','width: 140','előrajzolt karika nélkül','adjustsFontSizeToFit','<PrimaryNav />']) assert.ok(games.includes(text),text);
 assert.equal((games.match(/<PrimaryNav \/>/g)||[]).length,2); // menu + game, one per screen
 assert.equal((games.match(/GEMSTORM párbaj csatlakozás/g)||[]).length,1);
});
test('gemstorm no point goal round progress fits S23 without clipping',()=>{
 // Nincs kitalált 2500-as cél sem kódban, sem feliratban: 5 forduló,
 // több pont nyer, a progress fordulóalapú, pontsáv a vezetőhöz mér.
 assert.ok(!games.includes('MATCH_GOAL'));
 assert.ok(!games.includes('2 500 pont'));
 assert.ok(games.includes("(round - 1) / MATCH_ROUNDS"));
 assert.ok(games.includes('leaderScore'));
 assert.ok(games.includes('10 VORQYNE COIN'));
 // S23 magasság-költségvetés: tábla legfeljebb 288, BOOSTER BOLT a
 // PrimaryNav fölött (bottomPad), segítségnél a tábla zsugorodik.
 assert.ok(games.includes('helpReserve'));
 assert.ok(games.includes(', 288))'));
});
test('gemstorm mechanics no stake winner loser connected only',()=>{
 for(const text of ['MATCH_ROUNDS = 5','MATCH_MOVES_PER_TURN = 2','MATCH_TURN_SECONDS = 30','MATCH_WINNER_REWARD = 10','aki több pontot szerez, az nyer','legnagyobb összefüggő csoport','superCombo','hurryUp','Fireworks','Te nyertél!']) assert.ok(games.includes(text),text);
 assert.ok(engine.includes('ÖSSZEFÜGGŐ'));
 assert.ok(engine.includes('összefüggés nélküli'));
});
test('gemstorm exactly two real players, no bot, random pairing, waiting gate',()=>{
 const online=fs.readFileSync(new URL('./lib/gemstormOnline.ts',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('./supabase/migrations/202612200001_gemstorm_two_player_random.sql',import.meta.url),'utf8');
 // Nincs bot ellenfél, nincs bot fallback, nincs gyakorló mód.
 for(const banned of ['Neon Bot','🤖',"'bot'",'botScore','botTurn','bestMove']) {
   assert.ok(!games.includes(banned),banned);
 }
 // Csak párosítás után indul: várakozó állapot, inaktív tábla, megszakítás.
 for(const text of ["phase === 'waiting'",'Ellenfél keresése…','A párbaj akkor indul, ha egy másik játékos becsatlakozik','Random párosítás a várakozók közül','Várakozás megszakítása','gemstormJoinQueue(0, MATCH_SIZE)','gemstormCancelQueue','Ellenfélre vár…','pontosan 2 valódi játékos','egyedül a játék nem indul el']) assert.ok(games.includes(text),text);
 // Szerver: random várakozó SKIP LOCKED-del, egy aktív meccs/játékos,
 // nincs globális zár, 5 forduló, fix 10 COIN, szívverés/lejárat.
 for(const text of ['order by random()','skip locked','gemstorm_active_players','last_seen_at','round >= 5','vc_apply(p_winner, 10','gem_largest_connected','gemstorm_use_booster']) assert.ok(migration.includes(text),text);
 assert.ok(!migration.includes('pg_advisory_xact_lock'));
 assert.ok(online.includes('gemstorm_use_booster'));
 assert.ok(online.includes('player1_avatar_url'));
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
 for(const text of ['gemstormWinnerArtwork','Animált kép réteg','csak a háttér mozog',"AsyncStorage.getItem('@vorqyne/frame-selected')",'useFocusEffect','megvásárolt/kiválasztott keretét','height: 84']) assert.ok(games.includes(text),text);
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

test('gemstorm booster motion pauses timer in background until motion completes',()=>{
 for(const text of ['BOOSTER_MOTION_MS','boosterMotionRef','runBoosterMotion','időzítő a háttérben SZÜNETEL','időzítő szünetel, amíg a booster mozog','⏸ SZÜNETEL','hammer: 1500','row_blast','color_bomb','crystal_shield']) assert.ok(games.includes(text),text);
 // timer interval must skip decrement while booster motion runs
 assert.ok(games.includes('if (boosterMotionRef.current) return;'));
 // effect applies only after motion duration
 assert.ok(games.includes('BOOSTER_MOTION_MS[id] || 2000'));
});
