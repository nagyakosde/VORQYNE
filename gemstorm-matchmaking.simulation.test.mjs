// GEMSTORM párosítás — tervezett algoritmus szimulációja (nem éles kód).
//
// Tervezett működés:
// - A játékos sorba áll (várakozó állapot), a várakozást megszakíthatja.
// - A párosítási kör a várakozók közül RANDOM választ párokat
//   (nem mindig a legrégebben várakozót veszi előre).
// - Egy meccsben pontosan 2 játékos van, egy játékos nem lehet két meccsben.
// - Páratlan számú várakozónál 1 játékos várakozva marad; egyedül
//   nem indul játék, csak akkor, ha egy másik játékos becsatlakozik.
//
// Futtatás: node --test gemstorm-matchmaking.simulation.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';

// Seedelt RNG (mulberry32), hogy a random választás reprodukálhatóan
// tesztelhető legyen több eltérő futásban is.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class MatchmakingSimulation {
  constructor(seed = 1) {
    this.rng = mulberry32(seed);
    this.waiting = []; // sorba állás sorrendjében
    this.matches = []; // [{ id, players: [a, b] }]
    this.inMatch = new Set();
    this.nextMatchId = 1;
  }

  // Sorba állás. Dupla sorba állás vagy meccsben lévő játékos nem állhat sorba.
  join(playerId) {
    if (this.waiting.includes(playerId) || this.inMatch.has(playerId)) {
      return false;
    }
    this.waiting.push(playerId);
    return true;
  }

  // Várakozás megszakítása: csak várakozó játékos léphet ki a sorból.
  leave(playerId) {
    const i = this.waiting.indexOf(playerId);
    if (i === -1) return false;
    this.waiting.splice(i, 1);
    return true;
  }

  #takeRandomWaiter() {
    const i = Math.floor(this.rng() * this.waiting.length);
    return this.waiting.splice(i, 1)[0];
  }

  // Egy párosítási kör: amíg legalább 2 várakozó van, random párt alkot.
  // Egyedül maradt várakozóval nem indul játék.
  runMatchmakingRound() {
    const created = [];
    while (this.waiting.length >= 2) {
      const a = this.#takeRandomWaiter();
      const b = this.#takeRandomWaiter();
      const match = { id: this.nextMatchId++, players: [a, b] };
      this.matches.push(match);
      this.inMatch.add(a);
      this.inMatch.add(b);
      created.push(match);
    }
    return created;
  }
}

function queueOf(n, seed = 1) {
  const sim = new MatchmakingSimulation(seed);
  for (let i = 0; i < n; i++) assert.equal(sim.join(`jatekos-${i}`), true);
  return sim;
}

test('sorba állás: várakozók sorrendben, dupla csatlakozás elutasítva', () => {
  const sim = new MatchmakingSimulation(1);
  assert.equal(sim.join('anna'), true);
  assert.equal(sim.join('bela'), true);
  assert.equal(sim.join('anna'), false); // már sorban áll
  assert.deepEqual(sim.waiting, ['anna', 'bela']);
  assert.equal(sim.matches.length, 0); // párosítási kör nélkül még nincs meccs
});

test('várakozás megszakítása: kilépés a sorból, utána újra sorba állhat', () => {
  const sim = new MatchmakingSimulation(1);
  sim.join('anna');
  sim.join('bela');
  assert.equal(sim.leave('anna'), true);
  assert.deepEqual(sim.waiting, ['bela']);
  assert.equal(sim.leave('anna'), false); // már nincs a sorban
  assert.equal(sim.join('anna'), true);
  assert.deepEqual(sim.waiting, ['bela', 'anna']);
});

test('random választás: nem mindig a legrégebben várakozó kerül az első párba', (t) => {
  const firstPairs = new Set();
  let oldestLeftOutOfFirstPair = 0;
  const examples = [];

  for (let seed = 1; seed <= 50; seed++) {
    const sim = queueOf(10, seed); // jatekos-0 a legrégebben várakozó
    const [first] = sim.runMatchmakingRound();
    firstPairs.add([...first.players].sort().join(' + '));
    if (!first.players.includes('jatekos-0')) oldestLeftOutOfFirstPair++;
    if (seed <= 5) examples.push(`seed=${seed}: ${first.players.join(' + ')}`);
  }

  t.diagnostic(`első párok eltérő seedekkel: ${examples.join(' | ')}`);
  t.diagnostic(
    `50 futásból ${firstPairs.size} különböző első pár; ` +
      `a legrégebben várakozó ${oldestLeftOutOfFirstPair} futásban nem volt az első párban`,
  );
  assert.ok(firstPairs.size > 5, 'több futásban eltérő random választás várható');
  assert.ok(oldestLeftOutOfFirstPair > 0, 'nem mindig a legrégebbit kell választani');
});

test('ugyanaz a seed ugyanazt a párosítást adja (reprodukálható)', () => {
  const a = queueOf(20, 42);
  const b = queueOf(20, 42);
  a.runMatchmakingRound();
  b.runMatchmakingRound();
  assert.deepEqual(a.matches, b.matches);
});

test('pontosan 2 játékos/meccs, senki nincs két meccsben', () => {
  const sim = queueOf(50, 7);
  sim.runMatchmakingRound();
  assert.equal(sim.matches.length, 25);
  const seen = new Set();
  for (const match of sim.matches) {
    assert.equal(match.players.length, 2);
    assert.notEqual(match.players[0], match.players[1]);
    for (const p of match.players) {
      assert.ok(!seen.has(p), `${p} két meccsben szerepel`);
      seen.add(p);
    }
  }
  assert.equal(seen.size, 50);
  // Meccsben lévő játékos nem állhat újra sorba.
  assert.equal(sim.join(sim.matches[0].players[0]), false);
});

test('1000 várakozóból 500 párhuzamos pár, duplikáció nélkül', () => {
  const sim = queueOf(1000, 2026);
  const created = sim.runMatchmakingRound();
  assert.equal(created.length, 500);
  assert.equal(sim.matches.length, 500);
  assert.equal(sim.waiting.length, 0);
  const all = sim.matches.flatMap((m) => m.players);
  assert.equal(all.length, 1000);
  assert.equal(new Set(all).size, 1000);
});

test('páratlan számnál 1 marad várakozva, egyedül nem indul játék', () => {
  const sim = queueOf(7, 3);
  sim.runMatchmakingRound();
  assert.equal(sim.matches.length, 3);
  assert.equal(sim.waiting.length, 1);

  // A maradék egyedül hiába fut újabb párosítási kör, nem indul játék.
  assert.deepEqual(sim.runMatchmakingRound(), []);
  assert.equal(sim.matches.length, 3);
  assert.equal(sim.waiting.length, 1);

  // Ha egy másik játékos becsatlakozik, a párbaj elindulhat.
  const leftover = sim.waiting[0];
  assert.equal(sim.join('uj-jatekos'), true);
  const created = sim.runMatchmakingRound();
  assert.equal(created.length, 1);
  assert.deepEqual(new Set(created[0].players), new Set([leftover, 'uj-jatekos']));
  assert.equal(sim.waiting.length, 0);
});

test('egyetlen várakozóval és üres sorral nem indul játék', () => {
  const alone = queueOf(1, 5);
  assert.deepEqual(alone.runMatchmakingRound(), []);
  assert.equal(alone.matches.length, 0);
  assert.deepEqual(alone.waiting, ['jatekos-0']);

  const empty = new MatchmakingSimulation(5);
  assert.deepEqual(empty.runMatchmakingRound(), []);
  assert.equal(empty.matches.length, 0);
});
