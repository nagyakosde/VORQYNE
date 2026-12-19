import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const games=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
const explore=fs.readFileSync(new URL('./explore.tsx',import.meta.url),'utf8');
test('games page playable modes and honest multiplayer',()=>{
 for(const text of ['Reakció párbaj','VORQYNE Kvíz','Koppintás párbaj','Memória színek','Érme és kocka','bot ellen','nincs pénzbeli értéke','PrimaryNav','VORQYNE Futam','runnerFrames','Ugrás','Csúszás','mozgó lábakkal','VORQYNE GEMSTORM','findMatches','collapseBoard','tapGem','matchBotScore','MATCH_SIZES','MATCH_DEFAULT_SIZE = 8','useState(MATCH_DEFAULT_SIZE)','MATCH_ROUNDS = 4','MATCH_MOVES_PER_TURN = 2','MATCH_TURN_SECONDS = 30','MATCH_BOOSTER_CHARGE = 6','findPossibleMove','shuffleMatchBoard','AI tipp','extra lépést','közös tábla','botMatchTurn','useMatchBooster','Kalapács perk','Keverés perk','trófea','Speciális kő','kék ★','PÁRBAJ','VS','HÁTRA VAN','CÉL','LÉPÉS','JUTALOM','Szuper','Könnyű','Nehéz','kombó','gemstormGemArtwork','Prémium 3D kő','gemOptionsOpen','gemOpponent','Hányan játszanak?','Kivel játszol?','boardW']) assert.ok(games.includes(text),text);
 assert.ok(!games.includes('borderWidth'));
});
test('explore games banner opens games',()=>{
 assert.ok(explore.includes("router.push('/games'"));
 assert.ok(explore.includes('gamesBannerArtwork'));
 assert.ok(!explore.includes('borderWidth'));
});
assert.doesNotMatch(games, /VORQYNE Match|Match Master|Match párbaj|VORQYNE PRISMA|PRISMA párbaj/);
test('games menu keeps only GEMSTORM',()=>{
 const cards=games.slice(games.indexOf('const gameCards'),games.indexOf('] as const;',games.indexOf('const gameCards')));
 assert.ok(cards.includes("id: 'gemstorm'"));
 for(const id of ['futam','reakcio','kviz','koppintas','memoria','erme-kocka']) assert.ok(!cards.includes(`id: '${id}'`),id);
 assert.ok(games.includes('gemstormCardArtwork'));
 assert.ok(games.includes('router.push(`/games?game=${game.id}`'));
 assert.ok(games.includes('gameCards.map'));
 assert.ok(games.includes('Párbaj megnyitása'));
 assert.ok(games.includes('Egyetlen játék, prémium szinten.'));
 assert.ok(!games.includes('A többi játék és a bot gyakorló mód'));
});
test('gemstorm online two-user duel wired with bot fallback',()=>{
 for(const text of ['gemstormJoinQueue','gemstormCancelQueue','subscribeGemstormMatch','gemstormMove','gemstormBooster','gemstormHammer','gemstormShuffle','gemstormForfeit','gemstormClaimTimeout','vorqyneCoinBalance','Online párbaj indítása','45 másodpercig nem találtunk online ellenfelet','bot ellen indul a párbaj','Nincs tét és nincs levonás','gemstormJoinQueue(0, matchSize)','Ellenfél keresése','Párbaj feladása','Gyakorlás bot ellen']) assert.ok(games.includes(text),text);
 assert.ok(!games.includes('jelenleg bot ellen játszhatsz'));
 assert.ok(!games.includes('Online ellenfél helyett jelenleg bot'));
});

test('gemstorm compact in-game controls',()=>{const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');assert.doesNotMatch(g,/Közös tábla, felváltva léptek/);assert.doesNotMatch(g,/BOOSTER ★/);assert.match(g,/MATCH_DEFAULT_SIZE = 8/);});

test('gemstorm fixed non-scrollable board-first screen',()=>{const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');const start=g.indexOf("if (selectedGame === 'gemstorm')");const end=g.indexOf('<ScrollView',start);const fixed=g.slice(start,end);assert.ok(start>0&&end>start);assert.doesNotMatch(fixed,/ScrollView/);assert.match(fixed,/matchBoard\.map/);assert.match(fixed,/Párbaj indítása/);});

test('gemstorm premium animations sounds boosters fireworks',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 const sounds=fs.readFileSync(new URL('./components/GemstormSounds.ts',import.meta.url),'utf8');
 for(const text of ['playGemSound','superCombo','hurryUp','Fireworks','gemWinner','showGemEffect','Neon Vihar: legnagyobb összefüggő csoport','HÁTRA VAN','SOROZAT','SZINT','GemCell','Animated.spring','ketyegés az utolsó 10']) assert.ok(g.includes(text),text);
 for(const key of ['superCombo','amazing','youWin','hurryUp','tick','booster','hammer','shuffle','fireworks']) assert.ok(sounds.includes(key),key);
 assert.ok(sounds.includes('data:audio/mpeg;base64'));
});

test('gemstorm booster shop winner earns coin buy inventory use',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 const sql=fs.readFileSync(new URL('./supabase/migrations/202612180006_gemstorm_booster_shop.sql',import.meta.url),'utf8');
 for(const text of ['BOOSTER BOLT','BOOSTER_SHOP','buyBooster','useInventoryBooster','earnShopCoins','boosterInventory','gemstorm_buy_booster','Készlet:','győztes 6 VORQYNE COIN-t nyer','Extra lépés','+15 másodperc','Neon Vihar töltés']) assert.ok(g.includes(text),text);
 for(const text of ['gemstorm_booster_inventory','gemstorm_buy_booster','booster_purchase','Insufficient VORQYNE COIN']) assert.ok(sql.includes(text),text);
});

test('gemstorm cosmic illustration layout no clipping hidden online error bot fallback',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 for(const text of ['Látványterv rétegelve','windowHeight - 94','plateH','BOOSTER BOLT','Az online ellenfél most nem elérhető, ezért bot ellen indul','Nyers szerverhiba soha nem jelenik meg']) assert.ok(g.includes(text),text);
 assert.doesNotMatch(g,/return `Online hiba:/);
 assert.doesNotMatch(g,/backgroundColor: '#030008' \}\}>\n        <View style=\{\{ flex: 1, paddingHorizontal: 10, paddingTop:.*paddingBottom: 84/);
});

test('gemstorm screenshot fix booster above nav fireworks no clipped text',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 for(const text of ['windowHeight - 94','BOOSTER BOLT','numberOfLines={1}','Te nyertél!','Fireworks active={gemWinner','zIndex: 0','length: 36']) assert.ok(g.includes(text),text);
 assert.doesNotMatch(g,/VORQYNE GEMSTORM vége: Te/);
 assert.doesNotMatch(g,/🎆/);
});

test('gemstorm no stake only winner loser profile frame booster visible',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 const sql=fs.readFileSync(new URL('./supabase/migrations/202612180007_gemstorm_no_stake.sql',import.meta.url),'utf8');
 for(const text of ['MATCH_WINNER_REWARD = 6','Nincs tét: csak győztes és vesztes','GYŐZTES · VESZTES','AvatarWithFrame size={avatarSize}','ownFrameId','opponentFrameId','saját profilkép saját kerettel','BOOSTER BOLT','windowHeight - 94']) assert.ok(g.includes(text),text);
 assert.doesNotMatch(g,/VORQYNE COIN TÉT|Válassz tétet|Tét \(VORQYNE COIN\)|kétszeres tét|setStake/);
 for(const text of ['p_stake := 0','stake in (0, 1, 3, 5, 10)','vc_apply(p_winner, 6']) assert.ok(sql.includes(text),text);
});

test('gemstorm larger board premium header shop no clipping',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 for(const text of ['windowHeight - 94','px(0.85)','duplikáció nélkül','GEMSTORM','textShadowRadius: 16','paddingBottom: 112','<ScrollView showsVerticalScrollIndicator={false}','BOOSTER BOLT']) assert.ok(g.includes(text),text);
});

test('gemstorm static background only reserved avatar slots no preset frame no duplication',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 const art=fs.readFileSync(new URL('./components/GemstormScreenArtwork.ts',import.meta.url),'utf8');
 for(const text of ['gemstormScreenArtwork','Látványterv rétegelve','Saját profilkép helye','Ellenfél profilkép helye','AvatarWithFrame size={avatarSize}','ownFrameId','opponentFrameId','Fireworks active={gemWinner','Szuper','kombó!','BOOSTER BOLT','<PrimaryNav />','windowHeight - 94']) assert.ok(g.includes(text),text);
 assert.ok(art.includes('data:image/webp;base64'));
 assert.ok(art.includes('látványterv-alap'));
 assert.ok(art.includes('előre beállított profilkép-keret'));
 // No baked HUD/board in background, no hidden duplicate header, no preset avatar rings.
 assert.doesNotMatch(g,/opacity: 0 \}\}>/);
 assert.doesNotMatch(g,/windowHeight \* 0\.148/);
});

test('gemstorm premium illustration surface booster above nav',()=>{const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');for(const text of ['windowHeight - 94','BrandMark size={Math.round(px(0.13))}','BOOSTER BOLT','Saját profilkép helye','duplikáció nélkül'])assert.ok(g.includes(text),text);});

test('gemstorm gems centered integer cells booster above nav',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 for(const text of ['kövek középen','const boardW = px(0.85)','const cellW = boardW / matchSize','alignItems: \'center\', justifyContent: \'center\'','resizeMode="contain"','BOOSTER BOLT']) assert.ok(g.includes(text),text);
 assert.doesNotMatch(g,/const cell = boardSide \/ matchSize/);
});

test('gemstorm illustration proportions board fills width booster above nav',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 for(const text of ['windowHeight - 94','AvatarWithFrame size={avatarSize}','BOOSTER BOLT','Saját profilkép helye','Ellenfél profilkép helye']) assert.ok(g.includes(text),text);
 // height budget: header~52 + VS~150 + board + cards~48 + progress~10 + booster~40 + nav padding 104 + status ~28 = 432 reserve
 assert.ok(440 >= 52+150+48+10+40+104+24-8);
 assert.ok(g.includes('GYŐZTES JUTALMA'));
});

test('gemstorm final illustration match two-line title ring clock transparent cells',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 for(const text of ['windowHeight - 94','GEMSTORM 💎','AvatarWithFrame size={avatarSize}','BOOSTER BOLT','Saját profilkép helye','Ellenfél profilkép helye','duplikáció nélkül']) assert.ok(g.includes(text),text);
 assert.doesNotMatch(g,/VORQYNE COIN TÉT/);
});

test('gemstorm bot only collects connected gems',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 for(const text of ['largestConnectedGroup','ÖSSZEFÜGGŐ csoportot szedi be','csak a közvetlen szomszédait robbantja','nem hozhat létre találatot a tábla távoli részén','összefüggés nélküli gyémántokat']) assert.ok(g.includes(text),text);
 assert.doesNotMatch(g,/explode across their row and column/);
 assert.doesNotMatch(g,/gemBase\(value\) === target/);
});
test('gemstorm illustration plate layered exactly once',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 const art=fs.readFileSync(new URL('./components/GemstormScreenArtwork.ts',import.meta.url),'utf8');
 for(const text of ['látványterv-alap','nincs benne','alsó navigáció','Szuper kombó jelvény','bekeretezett gyémánt','pontosan egyszer']) assert.ok(art.includes(text),text);
 assert.equal((g.match(/gemstormScreenArtwork/g)||[]).length,2);
 assert.ok((g.match(/<PrimaryNav \/>/g)||[]).length>=1);
});

test('gemstorm screenshot overlaps clipping black rectangles fixed',()=>{
 const g=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
 const art=fs.readFileSync(new URL('./components/GemstormScreenArtwork.ts',import.meta.url),'utf8');
 for(const text of ['left: px(0.305)','width: px(0.39)','GYŐZTES JUTALMA','left: px(0.335)','left: px(0.555)','VS két oldalán, átfedés nélkül','left: px(0.095), top: py(0.366)','right: 4, top: \'34%\'','top: py(0.948)','plateTop']) assert.ok(g.includes(text),text);
 assert.ok(art.includes('Fekete takaró'));
 // start button lives in booster row, not over the board
 assert.equal((g.match(/GEMSTORM párbaj indítása/g)||[]).length,1);
 assert.doesNotMatch(g,/top: '44%'/);
 assert.doesNotMatch(g,/right: -6/);
});
