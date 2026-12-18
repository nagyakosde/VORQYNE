import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const games=fs.readFileSync(new URL('./games.tsx',import.meta.url),'utf8');
const explore=fs.readFileSync(new URL('./explore.tsx',import.meta.url),'utf8');
test('games page playable modes and honest multiplayer',()=>{
 for(const text of ['Reakció párbaj','VORQYNE Kvíz','Koppintás párbaj','Memória színek','Érme és kocka','bot ellen','nincs pénzbeli értéke','PrimaryNav','VORQYNE Futam','runnerFrames','Ugrás','Csúszás','mozgó lábakkal','VORQYNE GEMSTORM','findMatches','collapseBoard','tapGem','matchBotScores','MATCH_SIZES','MATCH_TIMES','MATCH_PLAYER_MODES','findPossibleMove','shuffleMatchBoard','AI tipp','Bónusz','játékos','×','mp','Könnyű','Nehéz','kombó']) assert.ok(games.includes(text),text);
 assert.ok(!games.includes('borderWidth'));
});
test('explore games banner opens games',()=>{
 assert.ok(explore.includes("router.push('/games'"));
 assert.ok(explore.includes('gamesBannerArtwork'));
 assert.ok(!explore.includes('borderWidth'));
});
assert.doesNotMatch(games, /VORQYNE Match|Match Master|Match párbaj|VORQYNE PRISMA|PRISMA párbaj/);
