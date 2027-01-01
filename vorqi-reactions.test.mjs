// VORQI reakció-állapotgép tesztek (Ákos specifikációja, 2027-01-01).
// Futtatás a repó gyökeréből: node --test vorqi-reactions.test.mjs
// (a meglévő *.test.mjs mintát követi)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VorqiReactionState as S,
  VorqiReactionEvent as E,
  nextVorqiReaction,
  isLoopingReaction,
  createVorqiReactionMachine,
  VORQI_IDLE_TO_YAWN_MS,
} from './lib/vorqiReactions.js';

test('belépés után alapállás jön', () => {
  assert.equal(nextVorqiReaction(S.ENTER, E.CLIP_ENDED), S.IDLE);
});

test('tétlenségi lánc: idle -> ásítás -> pingpong -> idle', () => {
  assert.equal(nextVorqiReaction(S.IDLE, E.IDLE_TIMEOUT), S.YAWN);
  assert.equal(nextVorqiReaction(S.YAWN, E.CLIP_ENDED), S.PINGPONG);
  assert.equal(nextVorqiReaction(S.PINGPONG, E.CLIP_ENDED), S.IDLE);
});

test('gépelés indulásakor az ásítás azonnal megszakad', () => {
  assert.equal(nextVorqiReaction(S.YAWN, E.TYPING_START), S.LISTENING);
});

test('gépelés indulásakor a pingpong azonnal megszakad', () => {
  assert.equal(nextVorqiReaction(S.PINGPONG, E.TYPING_START), S.LISTENING);
});

test('gépelés figyelés: mező ürülésekor vissza alapállásba', () => {
  assert.equal(nextVorqiReaction(S.LISTENING, E.TYPING_STOP), S.IDLE);
});

test('válaszgenerálás minden állapotból gépelésre vált', () => {
  for (const from of [S.ENTER, S.IDLE, S.LISTENING, S.YAWN, S.PINGPONG]) {
    assert.equal(nextVorqiReaction(from, E.RESPONSE_START), S.RESPONDING, `innen: ${from}`);
  }
});

test('válasz alatt a gépelés nem írja felül a gépelő animációt', () => {
  assert.equal(nextVorqiReaction(S.RESPONDING, E.TYPING_START), S.RESPONDING);
  assert.equal(nextVorqiReaction(S.RESPONDING, E.RESPONSE_DONE), S.IDLE);
});

test('tétlenségi időzítő csak idle-ban hat', () => {
  assert.equal(nextVorqiReaction(S.LISTENING, E.IDLE_TIMEOUT), S.LISTENING);
  assert.equal(nextVorqiReaction(S.RESPONDING, E.IDLE_TIMEOUT), S.RESPONDING);
  assert.equal(nextVorqiReaction(S.YAWN, E.IDLE_TIMEOUT), S.YAWN);
});

test('hurkolt és egyszeri klipek besorolása', () => {
  assert.equal(isLoopingReaction(S.IDLE), true);
  assert.equal(isLoopingReaction(S.LISTENING), true);
  assert.equal(isLoopingReaction(S.RESPONDING), true);
  assert.equal(isLoopingReaction(S.ENTER), false);
  assert.equal(isLoopingReaction(S.YAWN), false);
  assert.equal(isLoopingReaction(S.PINGPONG), false);
});

test('gép: teljes forgatókönyv a specifikáció sorrendjében', () => {
  const seen = [];
  const m = createVorqiReactionMachine((s) => seen.push(s));
  assert.equal(m.state, S.ENTER); // megnyitás: integetés
  m.dispatch(E.CLIP_ENDED);
  assert.equal(m.state, S.IDLE); // alapállás
  m.dispatch(E.IDLE_TIMEOUT);
  assert.equal(m.state, S.YAWN); // csak nézik: ásítás
  m.dispatch(E.CLIP_ENDED);
  assert.equal(m.state, S.PINGPONG); // továbbra is nézik: pingpong
  m.dispatch(E.TYPING_START);
  assert.equal(m.state, S.LISTENING); // gépelni kezdenek: azonnal figyel
  m.dispatch(E.TYPING_STOP);
  assert.equal(m.state, S.IDLE);
  m.dispatch(E.RESPONSE_START);
  assert.equal(m.state, S.RESPONDING); // VORQI válaszol: gépel
  m.dispatch(E.RESPONSE_DONE);
  assert.equal(m.state, S.IDLE);
  assert.deepEqual(seen, [S.IDLE, S.YAWN, S.PINGPONG, S.LISTENING, S.IDLE, S.RESPONDING, S.IDLE]);
});

test('tétlenségi küszöb pozitív, másodperc nagyságrendű', () => {
  assert.ok(VORQI_IDLE_TO_YAWN_MS >= 3000 && VORQI_IDLE_TO_YAWN_MS <= 15000);
});
