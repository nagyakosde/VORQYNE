import React, { useEffect, useRef, useState } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Image, Platform, StatusBar, useWindowDimensions, Animated, Easing } from 'react-native';
import { createVideoPlayer } from 'expo-video';
import { gemstormSounds } from '@/components/GemstormSounds';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { BrandMark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { gamesBannerArtwork, vorqyneCoinArtwork } from '@/components/GamesArtwork';
import { futamCardArtwork, gemstormCardArtwork, reakcioCardArtwork, kvizCardArtwork, koppintasCardArtwork, memoriaCardArtwork, ermeKockaCardArtwork } from '@/components/GameCardArtwork';
import { runnerFrames } from '@/components/RunnerArtwork';
import { gemstormGemArtwork } from '@/components/GemstormGemArtwork';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { gemstormJoinQueue, gemstormCancelQueue, gemstormGetMatch, gemstormMove, gemstormBooster, gemstormHammer, gemstormShuffle, gemstormForfeit, gemstormClaimTimeout, subscribeGemstormMatch, vorqyneCoinBalance, type GemstormMatch } from './lib/gemstormOnline';

// Ákos döntése: nincs tét, csak győztes és vesztes van.
const MATCH_WINNER_REWARD = 6;
const questions = [
  { q: 'Melyik a VORQYNE szlogenje?', a: ['YOUR WORLD. YOUR STAGE.', 'WATCH ONLY.', 'SLEEP MORE.'], correct: 0 },
  { q: 'Mire használható a VORQYNE COIN?', a: ['Keretekre és játékokra', 'Készpénzre váltásra', 'Banki utalásra'], correct: 0 },
  { q: 'Mi a LIVE ajándékok rendszere?', a: ['Külön COIN rendszer', 'VORQYNE COIN extra', 'Ingyenes matrica'], correct: 0 },
  { q: 'Hány LIVE vendég lehet legfeljebb?', a: ['6', '2', '20'], correct: 0 },
  { q: 'Melyik szín tartozik a VORQYNE világához?', a: ['Neon rózsaszín', 'Bézs', 'Olívazöld'], correct: 0 },
];
const memoryColors = ['#FF2EAA', '#7C3AED', '#2563EB', '#22D3EE'];
const MATCH_SIZES = [7, 8, 9] as const;
const MATCH_DEFAULT_SIZE = 8;
const MATCH_ROUNDS = 4;
const MATCH_MOVES_PER_TURN = 2;
const MATCH_TURN_SECONDS = 30;
const MATCH_BOOSTER_CHARGE = 6;
const MATCH_GOAL = 2500;
const MATCH_DIFFICULTIES = ['Könnyű', 'Normál', 'Nehéz'] as const;
const MATCH_BOT_NAME = 'Neon Bot';
// BOOSTER SHOP: a győztes VORQYNE COIN-t nyer, abból vásárol boostert.
const BOOSTER_SHOP = [
  { id: 'hammer', icon: '🔨', name: 'Kalapács', price: 5, ability: 'Egy kiválasztott követ összetör, lépés nélkül.' },
  { id: 'shuffle', icon: '🔀', name: 'Keverés', price: 5, ability: 'Újrakeveri a táblát, lépés nélkül.' },
  { id: 'extra_time', icon: '⏰', name: '+15 másodperc', price: 6, ability: '15 másodperccel több köridő.' },
  { id: 'extra_move', icon: '✨', name: 'Extra lépés', price: 8, ability: '+1 lépés az aktuális körben.' },
  { id: 'storm', icon: '⚡', name: 'Neon Vihar töltés', price: 10, ability: 'Azonnal feltölti a Neon Vihar boostert.' },
] as const;
type BoosterId = typeof BOOSTER_SHOP[number]['id'];
const gems = [
  { icon: '◆', colors: ['#FF2EAA', '#FF7AD7'] },
  { icon: '●', colors: ['#7C3AED', '#A78BFA'] },
  { icon: '★', colors: ['#2563EB', '#22D3EE'] },
  { icon: '■', colors: ['#F59E0B', '#FDE68A'] },
  { icon: '▲', colors: ['#22C55E', '#86EFAC'] },
  { icon: '♥', colors: ['#EF4444', '#FDA4AF'] },
] as const;
function randomGem() { return Math.floor(Math.random() * gems.length); }
function createMatchBoard(size = MATCH_DEFAULT_SIZE): number[] {
  for (let attempt = 0; attempt < 80; attempt++) {
    const board: number[] = [];
    for (let i = 0; i < size * size; i++) {
      let gem = randomGem();
      while ((i % size >= 2 && board[i - 1] === gem && board[i - 2] === gem) || (i >= size * 2 && board[i - size] === gem && board[i - size * 2] === gem)) gem = randomGem();
      board.push(gem);
    }
    if (findPossibleMove(board, size)) return board;
  }
  return Array.from({ length: size * size }, (_, i) => i % gems.length);
}
function gemBase(value: number) { return value >= 10 ? value - 10 : value; }
function findMatchGroups(board: number[], size = MATCH_DEFAULT_SIZE): number[][] {
  const groups: number[][] = [];
  for (let row = 0; row < size; row++) {
    let col = 0;
    while (col < size) {
      const value = gemBase(board[row * size + col]); let end = col + 1;
      while (end < size && gemBase(board[row * size + end]) === value) end++;
      if (value >= 0 && end - col >= 3) groups.push(Array.from({ length: end - col }, (_, k) => row * size + col + k));
      col = end;
    }
  }
  for (let col = 0; col < size; col++) {
    let row = 0;
    while (row < size) {
      const value = gemBase(board[row * size + col]); let end = row + 1;
      while (end < size && gemBase(board[end * size + col]) === value) end++;
      if (value >= 0 && end - row >= 3) groups.push(Array.from({ length: end - row }, (_, k) => (row + k) * size + col));
      row = end;
    }
  }
  return groups;
}
function findMatches(board: number[], size = MATCH_DEFAULT_SIZE): Set<number> {
  const matched = new Set<number>();
  findMatchGroups(board, size).forEach(group => group.forEach(i => matched.add(i)));
  return matched;
}
function evaluateMatchMove(board: number[], size: number, a: number, b: number) {
  const swapped = [...board]; [swapped[a], swapped[b]] = [swapped[b], swapped[a]];
  const groups = findMatchGroups(swapped, size);
  if (!groups.length) return -1;
  const matched = new Set<number>(); groups.forEach(group => group.forEach(i => matched.add(i)));
  const blueStars = [...matched].filter(i => gemBase(swapped[i]) === 2).length;
  const longest = Math.max(...groups.map(group => group.length));
  const specials = [...matched].filter(i => swapped[i] >= 10).length;
  return matched.size * 50 + blueStars * 35 + (longest >= 4 ? 220 : 0) + specials * 180;
}
function findBestMatchMoves(board: number[], size = MATCH_DEFAULT_SIZE): { move: [number, number]; score: number }[] {
  const moves: { move: [number, number]; score: number }[] = [];
  for (let i = 0; i < board.length; i++) {
    const row = Math.floor(i / size); const col = i % size;
    for (const j of [col + 1 < size ? i + 1 : -1, row + 1 < size ? i + size : -1]) {
      if (j < 0) continue;
      const score = evaluateMatchMove(board, size, i, j);
      if (score >= 0) moves.push({ move: [i, j], score });
    }
  }
  return moves.sort((a, b) => b.score - a.score);
}
function findPossibleMove(board: number[], size = MATCH_DEFAULT_SIZE): [number, number] | null {
  for (let i = 0; i < board.length; i++) {
    const row = Math.floor(i / size); const col = i % size;
    for (const j of [col + 1 < size ? i + 1 : -1, row + 1 < size ? i + size : -1]) {
      if (j < 0) continue;
      const swapped = [...board]; [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
      if (findMatches(swapped, size).size) return [i, j];
    }
  }
  return null;
}
function shuffleMatchBoard(board: number[], size = MATCH_DEFAULT_SIZE): number[] {
  for (let attempt = 0; attempt < 120; attempt++) {
    const shuffled = [...board];
    for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
    if (!findMatches(shuffled, size).size && findPossibleMove(shuffled, size)) return shuffled;
  }
  return createMatchBoard(size);
}
function collapseBoard(board: number[], matched: Set<number>, size = MATCH_DEFAULT_SIZE): number[] {
  const next = [...board];
  matched.forEach(i => { next[i] = -1; });
  for (let col = 0; col < size; col++) {
    const kept: number[] = [];
    for (let row = size - 1; row >= 0; row--) { const value = next[row * size + col]; if (value >= 0) kept.push(value); }
    for (let row = size - 1, k = 0; row >= 0; row--, k++) next[row * size + col] = k < kept.length ? kept[k] : randomGem();
  }
  return next;
}
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// GEMSTORM prémium hang: expo-video lejátszóval, OTA-val, új natív csomag nélkül.
function playGemSound(name: string) {
  try {
    const player: any = createVideoPlayer({ uri: gemstormSounds[name] } as any);
    player.volume = 1;
    player.play();
    setTimeout(() => { try { player.release?.(); } catch {} }, 6000);
  } catch {}
}
// Kő animáció: pop + esés rugóval minden értékváltozáskor.
function GemCell({ value, children }: { value: number; children: React.ReactNode }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start();
  }, [value]);
  return <Animated.View style={{ flex: 1, opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }] }}>{children}</Animated.View>;
}
// Tűzijáték a győztes profilképe mögött.
function Fireworks({ active }: { active: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    anim.setValue(0);
    const loop = Animated.loop(Animated.timing(anim, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [active]);
  if (!active) return null;
  const colors = ['#FF2EAA', '#F59E0B', '#22D3EE', '#A78BFA', '#22C55E', '#FF7AD7'];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -58, right: -58, top: -58, bottom: -58, zIndex: 0, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 36 }, (_, i) => {
        const angle = (i / 36) * Math.PI * 2;
        const dist = 44 + (i % 3) * 20;
        return <Animated.View key={i} style={{ position: 'absolute', width: i % 4 === 0 ? 8 : 5, height: i % 4 === 0 ? 8 : 5, borderRadius: 4, shadowColor: colors[i % colors.length], shadowOpacity: 1, shadowRadius: 8, elevation: 6, backgroundColor: colors[i % colors.length], opacity: anim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist] }) }, { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.3] }) }] }} />;
      })}
      <View pointerEvents="none" style={{ position: 'absolute', width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(255,46,170,0.16)', shadowColor: '#FF2EAA', shadowOpacity: 0.9, shadowRadius: 24, elevation: 4 }} />
    </View>
  );
}

// Ákos döntése (2026-12-18): egyetlen játék marad, a VORQYNE GEMSTORM,
// arra összpontosítunk prémium szinten. A többi játék nem jelenik meg a
// menüben és mélylinkkel sem érhető el (selectedGame csak innen választható).
const gameCards = [
  { id: 'gemstorm', title: 'VORQYNE GEMSTORM', subtitle: 'Online kőpárosító párbaj · 4 kör · közös tábla', artwork: gemstormCardArtwork },
] as const;
type GameId = typeof gameCards[number]['id'];

export default function Games() {
  const params = useLocalSearchParams<{ game?: string }>();
  const selectedGame = gameCards.some(game => game.id === params.game) ? params.game as GameId : null;
  const selectedCard = gameCards.find(game => game.id === selectedGame);
  const [balance, setBalance] = useState<number | null>(null);
  const [unlimited, setUnlimited] = useState(false);
  const [ownAvatarUrl, setOwnAvatarUrl] = useState<string | null>(null);
  const [ownFrameId, setOwnFrameId] = useState<string | null>(null);
  const [opponentAvatarUrl, setOpponentAvatarUrl] = useState<string | null>(null);
  const [opponentFrameId, setOpponentFrameId] = useState<string | null>(null);
  const [session, setSession] = useState(0);
  const [result, setResult] = useState('Nincs tét: csak győztes és vesztes. A győztes 6 VORQYNE COIN-t kap boosterre.');
  const [reactionState, setReactionState] = useState<'idle' | 'waiting' | 'ready'>('idle');
  const reactionStart = useRef(0);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizStarted, setQuizStarted] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [tapRunning, setTapRunning] = useState(false);
  const [sequence, setSequence] = useState<number[]>([]);
  const [memoryInput, setMemoryInput] = useState<number[]>([]);
  const [memoryShowing, setMemoryShowing] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const [runnerOn, setRunnerOn] = useState(false);
  const [runnerFrame, setRunnerFrame] = useState(0);
  const [runnerY, setRunnerY] = useState(0);
  const [runnerSlide, setRunnerSlide] = useState(0);
  const [runnerScore, setRunnerScore] = useState(0);
  const [runnerCoins, setRunnerCoins] = useState(0);
  const [runnerObjects, setRunnerObjects] = useState<{id:number;x:number;kind:'coin'|'barrier'|'sign'}[]>([]);
  const runnerRef = useRef({y:0,vy:0,slide:0,tick:0,speed:5,coins:0,score:0,objects:[] as {id:number;x:number;kind:'coin'|'barrier'|'sign'}[],next:70});
  const runnerTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [matchSize, setMatchSize] = useState(MATCH_DEFAULT_SIZE);
  const [matchDifficulty, setMatchDifficulty] = useState<(typeof MATCH_DIFFICULTIES)[number]>('Normál');
  const [matchBoard, setMatchBoard] = useState<number[]>(() => createMatchBoard(MATCH_DEFAULT_SIZE));
  const [matchSelected, setMatchSelected] = useState(-1);
  const [matchScore, setMatchScore] = useState(0);
  const [matchBotScore, setMatchBotScore] = useState(0);
  const [matchTime, setMatchTime] = useState(MATCH_TURN_SECONDS);
  const [matchRunning, setMatchRunning] = useState(false);
  const [matchMatched, setMatchMatched] = useState<Set<number>>(new Set());
  const [matchHint, setMatchHint] = useState<number[]>([]);
  const [matchCombo, setMatchCombo] = useState(0);
  const [matchRound, setMatchRound] = useState(1);
  const [matchTurn, setMatchTurn] = useState<'player' | 'bot'>('player');
  const [matchMovesLeft, setMatchMovesLeft] = useState(MATCH_MOVES_PER_TURN);
  const [matchPlayerCharge, setMatchPlayerCharge] = useState(0);
  const [matchBotCharge, setMatchBotCharge] = useState(0);
  const [matchHammerReady, setMatchHammerReady] = useState(true);
  const [matchShuffleReady, setMatchShuffleReady] = useState(true);
  const [matchHammerMode, setMatchHammerMode] = useState(false);
  const [matchTrophies, setMatchTrophies] = useState(0);
  const [escrowed, setEscrowed] = useState(0);
  const [onlineMatch, setOnlineMatch] = useState<GemstormMatch | null>(null);
  const [onlineUserId, setOnlineUserId] = useState<string | null>(null);
  const [onlineOpponentName, setOnlineOpponentName] = useState(MATCH_BOT_NAME);
  const [queueing, setQueueing] = useState(false);
  const [gemOptionsOpen, setGemOptionsOpen] = useState(false);
  const [gemOpponent, setGemOpponent] = useState<'online' | 'bot'>('online');
  const [gemPlayers, setGemPlayers] = useState(2);
  const [gemEffect, setGemEffect] = useState<'booster' | 'hammer' | 'shuffle' | null>(null);
  const [gemWinner, setGemWinner] = useState<'player' | 'bot' | null>(null);
  const [boosterShopOpen, setBoosterShopOpen] = useState(false);
  const [boosterInventory, setBoosterInventory] = useState<Record<string, number>>({});
  const [shopCoins, setShopCoins] = useState(0);
  useEffect(() => {
    AsyncStorage.multiGet(['@vorqyne/gemstorm-booster-inventory', '@vorqyne/gemstorm-shop-coins']).then(([[, inv], [, coins]]) => {
      if (inv) { try { setBoosterInventory(JSON.parse(inv)); } catch {} }
      if (coins) setShopCoins(Number(coins) || 0);
    }).catch(() => {});
  }, []);
  function saveBoosterState(inventory: Record<string, number>, coins: number) {
    setBoosterInventory(inventory); setShopCoins(coins);
    AsyncStorage.multiSet([['@vorqyne/gemstorm-booster-inventory', JSON.stringify(inventory)], ['@vorqyne/gemstorm-shop-coins', String(coins)]]).catch(() => {});
  }
  function earnShopCoins(amount: number) {
    setShopCoins(current => {
      const next = current + amount;
      AsyncStorage.setItem('@vorqyne/gemstorm-shop-coins', String(next)).catch(() => {});
      return next;
    });
  }
  async function buyBooster(id: BoosterId) {
    const item = BOOSTER_SHOP.find(b => b.id === id)!;
    // Szerveroldali vásárlás, ha a booster shop migráció már lefutott:
    // a győztes szerveren jóváírt VORQYNE COIN-jából von le.
    try {
      const { data, error } = await supabase.rpc('gemstorm_buy_booster', { p_booster: id });
      if (!error && data) {
        const next = { ...boosterInventory, [id]: Number((data as any).quantity ?? (boosterInventory[id] || 0) + 1) };
        saveBoosterState(next, shopCoins);
        setBalance(Number((data as any).balance ?? balance ?? 0));
        playGemSound('select');
        setResult(`🛒 ${item.icon} ${item.name} megvásárolva ${item.price} VORQYNE COIN-ért. Készleted: ${next[id]} db.`);
        return;
      }
      if (error && /Insufficient/i.test(error.message)) { setResult('Nincs elég VORQYNE COIN egyenleged. Nyerj párbajt, a győztes 6 VORQYNE COIN-t kap!'); playGemSound('invalid'); return; }
    } catch {}
    // Fallback a migráció lefutásáig: győzelmekből gyűjtött bolt-coin.
    if (shopCoins < item.price) { setResult(`Nincs elég bolt-coinod (${shopCoins}/${item.price}). Nyerj párbajt: a győztes ${MATCH_WINNER_REWARD} VORQYNE COIN-t kap!`); playGemSound('invalid'); return; }
    const next = { ...boosterInventory, [id]: (boosterInventory[id] || 0) + 1 };
    saveBoosterState(next, shopCoins - item.price);
    playGemSound('select');
    setResult(`🛒 ${item.icon} ${item.name} megvásárolva ${item.price} VORQYNE COIN-ért. Készleted: ${next[id]} db.`);
  }
  function useInventoryBooster(id: BoosterId) {
    const item = BOOSTER_SHOP.find(b => b.id === id)!;
    if ((boosterInventory[id] || 0) <= 0) { setBoosterShopOpen(true); return; }
    if (onlineRef.current?.status === 'active') { setResult('Online párbajban a fair play miatt csak a standard perkek használhatók. A bolt boosterei bot gyakorlásban működnek.'); return; }
    const state = matchState.current;
    if (!state.running || state.turn !== 'player' || matchBusy.current) { setResult(`${item.icon} ${item.name}: indíts párbajt, és a saját körödben használd.`); return; }
    const next = { ...boosterInventory, [id]: boosterInventory[id] - 1 };
    saveBoosterState(next, shopCoins);
    if (id === 'hammer') { state.playerHammer = true; syncMatchHud(); setMatchHammerMode(true); setResult('🔨 Kalapács készletből aktiválva: koppints a szétzúzandó kőre!'); }
    else if (id === 'shuffle') { state.playerShuffle = true; syncMatchHud(); void usePlayerShuffle(); }
    else if (id === 'storm') { state.playerCharge = MATCH_BOOSTER_CHARGE; syncMatchHud(); playGemSound('booster'); showGemEffect('booster'); setResult('⚡ Neon Vihar feltöltve készletből! Koppints a ⚡★ gombra a használathoz.'); }
    else if (id === 'extra_move') { state.movesLeft += 1; syncMatchHud(); playGemSound('select'); setResult('✨ Extra lépés készletből: +1 lépés ebben a körben!'); }
    else if (id === 'extra_time') { matchSecondsRef.current += 15; setMatchTime(matchSecondsRef.current); playGemSound('select'); setResult('⏰ +15 másodperc köridő készletből!'); }
  }
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const comboAnim = useRef(new Animated.Value(0)).current;
  const effectAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 0, duration: 650, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  useEffect(() => {
    if (matchCombo > 1) {
      comboAnim.setValue(0);
      Animated.spring(comboAnim, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }).start();
    }
  }, [matchCombo]);
  function showGemEffect(effect: 'booster' | 'hammer' | 'shuffle') {
    setGemEffect(effect);
    effectAnim.setValue(0);
    Animated.timing(effectAnim, { toValue: 1, duration: 750, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => setGemEffect(null));
  }
  // Óra ketyegés az utolsó 10 másodpercben + női angol figyelmeztetés.
  useEffect(() => {
    if (selectedGame !== 'gemstorm' || !matchRunning || matchTurn !== 'player') return;
    if (matchTime === 10) playGemSound('hurryUp');
    if (matchTime > 0 && matchTime <= 10) playGemSound('tick');
  }, [matchTime, matchRunning, matchTurn, selectedGame]);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [queueSeconds, setQueueSeconds] = useState(0);
  const onlineRef = useRef<GemstormMatch | null>(null);
  const onlineUserRef = useRef<string | null>(null);
  const queueCancelRef = useRef(false);
  const onlineFinishedRef = useRef<string | null>(null);
  const matchBusy = useRef(false);
  const matchTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const matchBoardRef = useRef(matchBoard);
  const matchSecondsRef = useRef(MATCH_TURN_SECONDS);
  const matchLastMoveRef = useRef(Date.now());
  const matchGeneration = useRef(0);
  const matchState = useRef({ score: 0, botScore: 0, running: false, size: MATCH_DEFAULT_SIZE, difficulty: 'Normál' as (typeof MATCH_DIFFICULTIES)[number], round: 1, turn: 'player' as 'player' | 'bot', movesLeft: MATCH_MOVES_PER_TURN, playerCharge: 0, botCharge: 0, playerHammer: true, playerShuffle: true, botHammer: true, botShuffle: true, trophies: 0 });
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem('@vorqyne/gemstorm-trophies').then(value => { if (alive && value) { const trophies = Number(value) || 0; setMatchTrophies(trophies); matchState.current.trophies = trophies; } }).catch(() => {});
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !alive) return;
      setOnlineUserId(auth.user.id); onlineUserRef.current = auth.user.id;
      try { const { data: prof } = await supabase.from('profiles').select('avatar_url,frame_id').eq('id', auth.user.id).maybeSingle(); if (alive && prof) { setOwnAvatarUrl((prof as any).avatar_url || null); setOwnFrameId((prof as any).frame_id || null); } } catch {}
      try {
        const wallet = await vorqyneCoinBalance();
        if (!alive) return;
        setBalance(wallet.balance); setEscrowed(wallet.escrowed); setUnlimited(false);
      } catch { if (alive) setBalance(null); }
    })();
    return () => { alive = false; if (reactionTimer.current) clearTimeout(reactionTimer.current); if (runnerTimer.current) clearInterval(runnerTimer.current); if (matchTimer.current) clearInterval(matchTimer.current); };
  }, []);

  useEffect(() => () => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    if (runnerTimer.current) clearInterval(runnerTimer.current);
    if (matchTimer.current) clearInterval(matchTimer.current);
    matchState.current.running = false;
    matchGeneration.current += 1;
    matchBusy.current = false;
    queueCancelRef.current = true;
  }, [selectedGame]);

  function settle(win: boolean, text: string) {
    // Nincs tét: csak győztes és vesztes, levonás nélkül.
    setSession(value => value + (win ? 1 : 0));
    setResult(text);
  }

  function startReaction() {
    setReactionState('waiting');
    setResult('Várj a zöld jelre, aztán koppints gyorsan!');
    reactionTimer.current = setTimeout(() => {
      reactionStart.current = Date.now();
      setReactionState('ready');
    }, 1200 + Math.random() * 2200);
  }
  function tapReaction() {
    if (reactionState === 'waiting') {
      if (reactionTimer.current) clearTimeout(reactionTimer.current); if (runnerTimer.current) clearInterval(runnerTimer.current);
      setReactionState('idle');
      settle(false, 'Túl korán koppintottál, a bot nyert.');
      return;
    }
    if (reactionState !== 'ready') return startReaction();
    const mine = Date.now() - reactionStart.current;
    const bot = Math.round(230 + Math.random() * 210);
    setReactionState('idle');
    settle(mine < bot, `Reakciód ${mine} ms, bot ${bot} ms. ${mine < bot ? 'Te nyertél!' : 'A bot volt gyorsabb.'}`);
  }

  function answerQuiz(index: number) {
    const nextScore = quizScore + (index === questions[quizIndex].correct ? 1 : 0);
    if (quizIndex + 1 >= questions.length) {
      const bot = Math.floor(Math.random() * 4) + 1;
      setQuizStarted(false); setQuizIndex(0); setQuizScore(0);
      settle(nextScore >= bot, `Kvíz vége: te ${nextScore}/${questions.length}, bot ${bot}/${questions.length}.`);
    } else {
      setQuizScore(nextScore); setQuizIndex(quizIndex + 1);
    }
  }

  function startTap() {
    setTapCount(0); setTapRunning(true); setResult('Koppints minél többször 5 másodperc alatt!');
    setTimeout(() => {
      setTapRunning(false);
      setTapCount(current => {
        const bot = 24 + Math.floor(Math.random() * 18);
        settle(current >= bot, `Koppintás: te ${current}, bot ${bot}.`);
        return current;
      });
    }, 5000);
  }

  function startMemory() {
    const next = Array.from({ length: 5 }, () => Math.floor(Math.random() * 4));
    setSequence(next); setMemoryInput([]); setMemoryShowing(true); setResult('Figyeld a színek sorrendjét!');
    next.forEach((value, index) => {
      setTimeout(() => setHighlight(value), 450 * index + 250);
      setTimeout(() => setHighlight(-1), 450 * index + 620);
    });
    setTimeout(() => { setMemoryShowing(false); setResult('Most koppints ugyanabban a sorrendben!'); }, 450 * next.length + 350);
  }
  function tapMemory(index: number) {
    if (memoryShowing || !sequence.length) return;
    const next = [...memoryInput, index];
    setMemoryInput(next);
    if (sequence[next.length - 1] !== index) {
      setSequence([]); settle(false, 'Memóriajáték: hibás sorrend, a bot nyert.'); return;
    }
    if (next.length === sequence.length) {
      setSequence([]); settle(true, 'Memóriajáték: tökéletes sorrend, te nyertél!');
    }
  }

  function coinFlip(choice: string) {
    const landed = Math.random() < 0.5 ? 'Fej' : 'Írás';
    settle(choice === landed, `Érme: ${landed}. Te ${choice} oldalt választottál.`);
  }
  function dice() {
    const mine = 1 + Math.floor(Math.random() * 6);
    const bot = 1 + Math.floor(Math.random() * 6);
    settle(mine >= bot, `Kocka: te ${mine}, bot ${bot}.`);
  }


  function stopRunner(hit:boolean){
    if(runnerTimer.current) clearInterval(runnerTimer.current);
    runnerTimer.current=null; setRunnerOn(false);
    const r=runnerRef.current;
    if(hit) settle(r.coins>=5, `VORQYNE Futam vége: ${Math.floor(r.score)} pont, ${r.coins} VORQYNE COIN gyűjtve.`);
  }
  function startRunner(){
    if(runnerTimer.current) clearInterval(runnerTimer.current);
    runnerRef.current={y:0,vy:0,slide:0,tick:0,speed:5,coins:0,score:0,objects:[],next:55};
    setRunnerY(0); setRunnerSlide(0); setRunnerScore(0); setRunnerCoins(0); setRunnerObjects([]); setRunnerOn(true);
    setResult('VORQYNE Futam: ugorj az akadály fölött, csússz a tábla alatt, gyűjts VORQYNE COIN-t!');
    runnerTimer.current=setInterval(()=>{
      const r=runnerRef.current; r.tick++; r.score+=r.speed/8; r.speed=Math.min(10,5+r.score/450);
      if(r.y>0||r.vy!==0){ r.y+=r.vy; r.vy-=2.1; if(r.y<=0){r.y=0;r.vy=0;} }
      if(r.slide>0) r.slide--;
      if(--r.next<=0){ const kinds=['coin','barrier','sign','coin'] as const; r.objects.push({id:Date.now()+Math.random(),x:360,kind:kinds[Math.floor(Math.random()*kinds.length)]}); r.next=52+Math.floor(Math.random()*38); }
      let hit=false;
      r.objects=r.objects.map(o=>({...o,x:o.x-r.speed})).filter(o=>{
        if(o.x<-40) return false;
        const near=o.x>48&&o.x<105;
        if(near&&o.kind==='coin'&&r.y<105){ r.coins++; return false; }
        if(near&&o.kind==='barrier'&&r.y<48) hit=true;
        if(near&&o.kind==='sign'&&r.slide<=0&&r.y<20) hit=true;
        return true;
      });
      setRunnerFrame(Math.floor(r.tick/2)%runnerFrames.length);
      setRunnerY(r.y); setRunnerSlide(r.slide); setRunnerScore(Math.floor(r.score)); setRunnerCoins(r.coins); setRunnerObjects([...r.objects]);
      if(hit) stopRunner(true);
    },50);
  }
  function runnerJump(){ const r=runnerRef.current; if(!runnerOn) return startRunner(); if(r.y===0){r.vy=15;r.slide=0;} }
  function runnerDuck(){ const r=runnerRef.current; if(runnerOn&&r.y===0) r.slide=13; }

  function syncMatchHud() {
    const state = matchState.current;
    setMatchScore(state.score); setMatchBotScore(state.botScore); setMatchRound(state.round);
    setMatchTurn(state.turn); setMatchMovesLeft(state.movesLeft);
    setMatchPlayerCharge(state.playerCharge); setMatchBotCharge(state.botCharge);
    setMatchHammerReady(state.playerHammer); setMatchShuffleReady(state.playerShuffle);
    setMatchTime(matchSecondsRef.current);
  }
  function chooseMatchSize(size: number) {
    if (matchRunning || queueing) return;
    const board = createMatchBoard(size);
    setMatchSize(size); setMatchBoard(board); matchBoardRef.current = board; setMatchSelected(-1); setMatchHint([]);
  }
  function showMatchHint() {
    if (!matchState.current.running || matchState.current.turn !== 'player') return;
    const move = findPossibleMove(matchBoardRef.current, matchState.current.size);
    if (!move) { setResult('AI: nincs lehetséges lépés, újrakeverem a táblát.'); return; }
    setMatchHint(move); matchLastMoveRef.current = Date.now();
    setResult('AI tipp: a világító két követ cseréld fel!');
  }
  function addMatchScore(actor: 'player' | 'bot', gained: number, blueStars: number) {
    const state = matchState.current;
    if (actor === 'player') { state.score += gained; state.playerCharge = Math.min(MATCH_BOOSTER_CHARGE, state.playerCharge + blueStars); }
    else { state.botScore += gained; state.botCharge = Math.min(MATCH_BOOSTER_CHARGE, state.botCharge + blueStars); }
    syncMatchHud();
  }
  async function resolveMatch(board: number[], actor: 'player' | 'bot', preferred = -1) {
    let current = board; let combo = 0; let gained = 0; let blueStars = 0; let extraMove = false;
    const size = matchState.current.size;
    while (matchState.current.running) {
      const groups = findMatchGroups(current, size);
      if (!groups.length) break;
      combo += 1;
      const matched = new Set<number>(); groups.forEach(group => group.forEach(i => matched.add(i)));
      const longest = groups.reduce((best, group) => group.length > best.length ? group : best, groups[0]);
      if (longest.length >= 4) extraMove = true;
      // Special pieces explode across their row and column when matched.
      let expanded = true;
      while (expanded) {
        expanded = false;
        [...matched].forEach(i => {
          if (current[i] < 10) return;
          const row = Math.floor(i / size); const col = i % size;
          for (let k = 0; k < size; k++) {
            if (!matched.has(row * size + k)) { matched.add(row * size + k); expanded = true; }
            if (!matched.has(k * size + col)) { matched.add(k * size + col); expanded = true; }
          }
        });
      }
      let specialCell = -1;
      if (longest.length >= 4) {
        specialCell = longest.includes(preferred) ? preferred : longest[Math.floor(longest.length / 2)];
        if (current[specialCell] >= 10) specialCell = -1;
      }
      const cleared = new Set([...matched].filter(i => i !== specialCell));
      blueStars += [...cleared].filter(i => gemBase(current[i]) === 2).length;
      gained += cleared.size * 50 * combo + (longest.length >= 4 ? 200 : 0);
      setMatchMatched(cleared); setMatchCombo(combo);
      if (actor === 'player') { if (combo >= 3) playGemSound('amazing'); else if (combo === 2) playGemSound('superCombo'); else playGemSound('match'); }
      await sleep(300);
      const next = [...current];
      if (specialCell >= 0) next[specialCell] = gemBase(next[specialCell]) + 10;
      current = collapseBoard(next, cleared, size);
      setMatchBoard(current); matchBoardRef.current = current; setMatchMatched(new Set());
      await sleep(230);
      preferred = -1;
    }
    if (matchState.current.running && !findPossibleMove(current, size)) {
      current = shuffleMatchBoard(current, size);
      setMatchBoard(current); matchBoardRef.current = current;
      setResult('AI: nem maradt lehetséges lépés, újrakevertem a közös kőtáblát!');
    }
    if (gained || blueStars) addMatchScore(actor, gained, blueStars);
    return { board: current, gained, blueStars, extraMove, combo };
  }
  async function clearMatchCells(cells: Set<number>, actor: 'player' | 'bot', label: string) {
    const size = matchState.current.size;
    const board = matchBoardRef.current;
    const blueStars = [...cells].filter(i => gemBase(board[i]) === 2).length;
    const gained = cells.size * 60;
    setMatchMatched(cells);
    await sleep(300);
    const collapsed = collapseBoard(board, cells, size);
    setMatchBoard(collapsed); matchBoardRef.current = collapsed; setMatchMatched(new Set());
    addMatchScore(actor, gained, blueStars);
    const resolved = await resolveMatch(collapsed, actor);
    setResult(`${label} +${gained + resolved.gained} pont${resolved.combo > 1 ? ` · Szuper kombó ×${resolved.combo}` : ''}.`);
    return resolved;
  }
  async function useMatchBooster(actor: 'player' | 'bot') {
    const state = matchState.current;
    const charge = actor === 'player' ? state.playerCharge : state.botCharge;
    if (!state.running || charge < MATCH_BOOSTER_CHARGE) return null;
    if (actor === 'player') { state.playerCharge = 0; playGemSound('booster'); showGemEffect('booster'); } else state.botCharge = 0;
    syncMatchHud();
    const counts = gems.map((_, gem) => matchBoardRef.current.filter(value => gemBase(value) === gem).length);
    const target = counts.indexOf(Math.max(...counts));
    const cells = new Set(matchBoardRef.current.map((value, i) => gemBase(value) === target ? i : -1).filter(i => i >= 0));
    return clearMatchCells(cells, actor, actor === 'player' ? '⚡ Neon Vihar booster, lépés nélkül!' : '⚡ A bot Neon Vihar boostert használt, lépés nélkül!');
  }
  async function usePlayerBooster() {
    if (onlineRef.current?.status === 'active') { playGemSound('booster'); showGemEffect('booster'); await applyOnlineAction(match => gemstormBooster(match)); return; }
    if (!matchRunning || matchBusy.current || matchState.current.turn !== 'player' || matchPlayerCharge < MATCH_BOOSTER_CHARGE) return;
    matchBusy.current = true;
    const resolved = await useMatchBooster('player');
    if (resolved?.extraMove) { matchState.current.movesLeft += 1; syncMatchHud(); setResult('⚡ Booster kész, és a 4+ találat extra lépést adott!'); }
    matchBusy.current = false;
  }
  async function usePlayerShuffle() {
    if (onlineRef.current?.status === 'active') { playGemSound('shuffle'); showGemEffect('shuffle'); await applyOnlineAction(match => gemstormShuffle(match)); return; }
    const state = matchState.current;
    if (!state.running || matchBusy.current || state.turn !== 'player' || !state.playerShuffle) return;
    state.playerShuffle = false; syncMatchHud(); playGemSound('shuffle'); showGemEffect('shuffle');
    const board = shuffleMatchBoard(matchBoardRef.current, state.size);
    setMatchBoard(board); matchBoardRef.current = board; setMatchSelected(-1); setMatchHint([]);
    setResult('🔀 Keverés perk használva, lépés nélkül. Ez meccsenként egyszer jár.');
  }
  function endMatch() {
    if (matchTimer.current) clearInterval(matchTimer.current);
    matchTimer.current = null; matchGeneration.current += 1;
    matchState.current.running = false; matchBusy.current = false;
    setMatchRunning(false); setMatchSelected(-1); setMatchHint([]); setMatchHammerMode(false);
    const { score, botScore } = matchState.current;
    const won = score > botScore;
    const draw = score === botScore;
    setGemWinner(draw ? null : won ? 'player' : 'bot');
    if (won) { playGemSound('youWin'); playGemSound('fireworks'); playGemSound('win'); earnShopCoins(MATCH_WINNER_REWARD); }
    const trophyChange = draw ? 0 : won ? 13 : -Math.min(5, matchState.current.trophies);
    matchState.current.trophies = Math.max(0, matchState.current.trophies + trophyChange);
    setMatchTrophies(matchState.current.trophies);
    AsyncStorage.setItem('@vorqyne/gemstorm-trophies', String(matchState.current.trophies)).catch(() => {});
    settle(won, draw ? `🤝 Döntetlen ${score.toLocaleString('hu-HU')} – ${botScore.toLocaleString('hu-HU')}. Nincs tét, nincs levonás.` : won ? `🏆 Te nyertél! ${score.toLocaleString('hu-HU')} – ${botScore.toLocaleString('hu-HU')} · +${MATCH_WINNER_REWARD} VORQYNE COIN · 🏆 +${trophyChange} trófea` : `🤖 Vesztettél: a bot nyert ${botScore.toLocaleString('hu-HU')} – ${score.toLocaleString('hu-HU')} ponttal. Nincs tét, nincs levonás.`);
  }
  function finishMatchTurn(actor: 'player' | 'bot', generation: number) {
    const state = matchState.current;
    if (!state.running || generation !== matchGeneration.current) return;
    setMatchSelected(-1); setMatchHint([]); setMatchHammerMode(false); setMatchCombo(0);
    if (actor === 'player') {
      state.turn = 'bot'; state.movesLeft = MATCH_MOVES_PER_TURN; matchSecondsRef.current = MATCH_TURN_SECONDS; syncMatchHud();
      setResult(`🤖 ${MATCH_BOT_NAME} köre a közös táblán, ${MATCH_MOVES_PER_TURN} lépéssel.`);
      setTimeout(() => { void botMatchTurn(generation); }, 750);
    } else if (state.round >= MATCH_ROUNDS) {
      endMatch();
    } else {
      state.round += 1; state.turn = 'player'; state.movesLeft = MATCH_MOVES_PER_TURN; matchSecondsRef.current = MATCH_TURN_SECONDS; matchLastMoveRef.current = Date.now(); syncMatchHud();
      setResult(`▶ ${state.round}. kör: te jössz, ${MATCH_MOVES_PER_TURN} lépésed van.`);
    }
  }
  async function afterMatchMove(actor: 'player' | 'bot', extraMove: boolean, generation: number) {
    const state = matchState.current;
    state.movesLeft = state.movesLeft - 1 + (extraMove ? 1 : 0);
    if (actor === 'player' && matchSecondsRef.current <= 0) state.movesLeft = 0;
    syncMatchHud();
    if (extraMove) setResult('✨ 4 vagy több kő: extra lépést kaptál!');
    await sleep(350);
    if (!state.running || generation !== matchGeneration.current) return;
    if (state.movesLeft <= 0) finishMatchTurn(actor, generation);
    else if (actor === 'player') setResult(`Még ${state.movesLeft} lépésed van ebben a körben.`);
  }
  async function botMatchTurn(generation: number) {
    const state = matchState.current;
    if (!state.running || generation !== matchGeneration.current || state.turn !== 'bot') return;
    matchBusy.current = true;
    if (state.botCharge >= MATCH_BOOSTER_CHARGE) {
      const boosted = await useMatchBooster('bot');
      if (boosted?.extraMove) state.movesLeft += 1;
      syncMatchHud(); await sleep(450);
    }
    if (state.botHammer && state.round >= 3 && state.botScore + 150 < state.score) {
      state.botHammer = false;
      const target = matchBoardRef.current.findIndex(value => value >= 10 || gemBase(value) === 2);
      if (target >= 0) await clearMatchCells(new Set([target]), 'bot', '🔨 A bot kalapács perket használt, lépés nélkül!');
      await sleep(400);
    }
    while (state.running && generation === matchGeneration.current && state.turn === 'bot' && state.movesLeft > 0) {
      const moves = findBestMatchMoves(matchBoardRef.current, state.size);
      if (!moves.length) {
        if (state.botShuffle) { state.botShuffle = false; setResult('🔀 A bot keverés perket használt.'); }
        const board = shuffleMatchBoard(matchBoardRef.current, state.size);
        setMatchBoard(board); matchBoardRef.current = board; await sleep(500); continue;
      }
      const pick = state.difficulty === 'Könnyű' ? moves[Math.floor(Math.random() * moves.length)] : state.difficulty === 'Normál' ? moves[Math.floor(Math.random() * Math.min(3, moves.length))] : moves[0];
      const [a, b] = pick.move;
      setMatchHint([a, b]); await sleep(700);
      if (!state.running || generation !== matchGeneration.current) break;
      const swapped = [...matchBoardRef.current]; [swapped[a], swapped[b]] = [swapped[b], swapped[a]];
      setMatchBoard(swapped); matchBoardRef.current = swapped; setMatchHint([]);
      await sleep(220);
      const resolved = await resolveMatch(swapped, 'bot', b);
      setResult(`🤖 ${MATCH_BOT_NAME}: +${resolved.gained} pont${resolved.combo > 1 ? ` · Szuper kombó ×${resolved.combo}` : ''}${resolved.blueStars ? ` · +${resolved.blueStars} kék csillag` : ''}.`);
      await afterMatchMove('bot', resolved.extraMove, generation);
    }
    matchBusy.current = false;
  }

  async function refreshVorqyneBalance() {
    try { const wallet = await vorqyneCoinBalance(); setBalance(wallet.balance); setEscrowed(wallet.escrowed); } catch {}
  }
  function onlineErrorText(error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (/Insufficient/i.test(message)) return 'Az online párbaj most nem elérhető.';
    if (/Authentication/i.test(message)) return 'Az online párbajhoz jelentkezz be újra.';
    if (/Not your turn/i.test(message)) return 'Most az ellenfeled köre van a közös táblán.';
    if (/Swap creates no match/i.test(message)) return 'Ez a csere nem ad találatot, nem számít lépésnek. Próbálj másikat!';
    if (/Stale match version/i.test(message)) return 'A tábla közben frissült az ellenfél lépésével, próbáld újra.';
    if (/Booster not charged/i.test(message)) return 'A booster még nincs feltöltve: 6 kék ★ kell hozzá.';
    if (/already used/i.test(message)) return 'Ezt a perket már használtad ebben a meccsben.';
    if (/already finished/i.test(message)) return 'Ez a párbaj már véget ért.';
    return 'Az online párbaj most nem elérhető.'; // Nyers szerverhiba soha nem jelenik meg a felületen.
  }
  function syncOnlineMatch(match: GemstormMatch) {
    const userId = onlineUserRef.current;
    if (!userId) return;
    if (onlineRef.current && onlineRef.current.id === match.id && match.version < onlineRef.current.version) return;
    onlineRef.current = match; setOnlineMatch(match);
    const mine = match.player1 === userId;
    const opponentName = (mine ? match.player2_name : match.player1_name) || 'VORQYNE játékos';
    setOnlineOpponentName(opponentName);
    const opponentId = mine ? match.player2 : match.player1;
    if (opponentId) { void (async () => { try { const { data } = await supabase.from('profiles').select('avatar_url,frame_id').eq('id', opponentId).maybeSingle(); if (data) { setOpponentAvatarUrl((data as any).avatar_url || null); setOpponentFrameId((data as any).frame_id || null); } } catch {} })(); }
    setMatchSize(match.board_size); setMatchBoard(match.board); matchBoardRef.current = match.board;
    setMatchScore(mine ? match.score1 : match.score2);
    setMatchBotScore(mine ? match.score2 : match.score1);
    setMatchPlayerCharge(mine ? match.charge1 : match.charge2);
    setMatchBotCharge(mine ? match.charge2 : match.charge1);
    setMatchHammerReady(mine ? match.hammer1 : match.hammer2);
    setMatchShuffleReady(mine ? match.shuffle1 : match.shuffle2);
    setMatchRound(match.round); setMatchMovesLeft(match.moves_left);
    setMatchTurn(match.current_turn === userId ? 'player' : 'bot');
    setMatchTime(Math.max(0, Math.ceil((new Date(match.turn_deadline).getTime() - Date.now()) / 1000)));
    setMatchSelected(-1); setMatchHint([]); setMatchMatched(new Set());
    matchState.current = { ...matchState.current, score: mine ? match.score1 : match.score2, botScore: mine ? match.score2 : match.score1, running: match.status === 'active', size: match.board_size, round: match.round, turn: match.current_turn === userId ? 'player' : 'bot', movesLeft: match.moves_left, playerCharge: mine ? match.charge1 : match.charge2, botCharge: mine ? match.charge2 : match.charge1, playerHammer: mine ? match.hammer1 : match.hammer2, playerShuffle: mine ? match.shuffle1 : match.shuffle2 };
    setMatchRunning(match.status === 'active');
    if (match.status === 'finished' && onlineFinishedRef.current !== match.id) {
      onlineFinishedRef.current = match.id;
      const won = match.winner === userId;
      setGemWinner(match.winner ? (won ? 'player' : 'bot') : null);
      if (won) { playGemSound('youWin'); playGemSound('fireworks'); playGemSound('win'); earnShopCoins(MATCH_WINNER_REWARD); }
      const draw = !match.winner;
      const reason = match.finish_reason === 'forfeit' ? 'feladás' : match.finish_reason === 'timeout' ? 'időtúllépés' : draw ? 'döntetlen' : 'pontszám';
      setResult(draw
        ? `🤝 Döntetlen (${reason}). Nincs tét, nincs levonás.`
        : won
          ? `🏆 Te nyertél ${opponentName} ellen (${reason})! +${MATCH_WINNER_REWARD} VORQYNE COIN`
          : `⚔ Vesztettél: ${opponentName} nyert (${reason}). Nincs tét, nincs levonás.`);
      void refreshVorqyneBalance();
    } else if (match.status === 'active') {
      setResult(match.current_turn === userId
        ? `⚔ Online párbaj ${opponentName} ellen, közös tábla. Te jössz, ${match.moves_left} lépésed van. Nincs tét, csak győztes és vesztes.`
        : `⚔ Online párbaj ${opponentName} ellen, közös tábla. Az ellenfeled lép, a tábla élőben frissül.`);
    }
  }
  async function applyOnlineAction(action: (match: GemstormMatch) => Promise<GemstormMatch>) {
    const match = onlineRef.current;
    if (!match || match.status !== 'active' || matchBusy.current) return;
    matchBusy.current = true;
    try { syncOnlineMatch(await action(match)); }
    catch (error) {
      setResult(onlineErrorText(error));
      try { syncOnlineMatch(await gemstormGetMatch(match.id)); } catch {}
    } finally { matchBusy.current = false; }
  }
  async function startOnlineMatch() {
    if (queueing || (onlineRef.current && onlineRef.current.status === 'active')) return;
    if (matchTimer.current) clearInterval(matchTimer.current);
    matchState.current.running = false; setMatchRunning(false);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { startMatch(); setResult('🤖 Bot ellen indul a párbaj. Nincs tét, csak győztes és vesztes.'); return; }
    setOnlineUserId(auth.user.id); onlineUserRef.current = auth.user.id;
    onlineRef.current = null; setOnlineMatch(null); onlineFinishedRef.current = null; setGemWinner(null);
    queueCancelRef.current = false; setQueueing(true);
    const started = Date.now(); const timeoutMs = 45000;
    setResult(`🔎 Ellenfél keresése online, tét nélkül: ${matchSize}×${matchSize} tábla. Ha 45 másodpercig nincs ellenfél, bot ellen indul a párbaj.`);
    try {
      for (;;) {
        if (queueCancelRef.current) { await gemstormCancelQueue().catch(() => {}); setResult('Ellenfélkeresés megszakítva. Bot ellen gyakorolhatsz, vagy indíts új online keresést.'); return; }
        const joined = await gemstormJoinQueue(0, matchSize); // 0 = nincs tét, csak győztes/vesztes
        if (joined.status === 'matched') {
          syncOnlineMatch(joined.match);
          void refreshVorqyneBalance();
          return;
        }
        const left = Math.ceil((timeoutMs - (Date.now() - started)) / 1000);
        setQueueSeconds(Math.max(0, left));
        if (left <= 0) {
          await gemstormCancelQueue().catch(() => {});
          startMatch();
          setResult('⏱ 45 másodpercig nem találtunk online ellenfelet, ezért bot ellen indul a párbaj. Nincs tét és nincs levonás.');
          return;
        }
        await sleep(2500);
      }
    } catch (error) {
      // Online hiba (pl. hiányzó szerverfüggvény) nem látszik nyersen:
      // automatikusan bot ellen indul a párbaj, barátságos üzenettel.
      startMatch();
      setResult('🤖 Az online ellenfél most nem elérhető, ezért bot ellen indul a párbaj. Nincs tét és nincs levonás.');
    } finally { setQueueing(false); setQueueSeconds(0); }
  }
  function cancelOnlineQueue() { queueCancelRef.current = true; }
  async function forfeitOnlineMatch() {
    const match = onlineRef.current;
    if (!match || match.status !== 'active') return;
    await applyOnlineAction(() => gemstormForfeit(match.id));
  }
  useEffect(() => {
    const matchId = onlineMatch?.id;
    if (!matchId || onlineMatch?.status !== 'active') return;
    const unsubscribe = subscribeGemstormMatch(matchId, syncOnlineMatch);
    let timeoutClaimedFor = -1;
    const poll = setInterval(() => { gemstormGetMatch(matchId).then(syncOnlineMatch).catch(() => {}); }, 3000);
    const clock = setInterval(() => {
      const match = onlineRef.current;
      if (!match || match.id !== matchId || match.status !== 'active') return;
      const left = Math.ceil((new Date(match.turn_deadline).getTime() - Date.now()) / 1000);
      setMatchTime(Math.max(0, left));
      if (left <= 0 && timeoutClaimedFor !== match.version) {
        timeoutClaimedFor = match.version;
        gemstormClaimTimeout(matchId).then(syncOnlineMatch).catch(() => {});
      }
    }, 500);
    return () => { unsubscribe(); clearInterval(poll); clearInterval(clock); };
  }, [onlineMatch?.id, onlineMatch?.status]);

  function startMatch() {
    onlineRef.current = null; setOnlineMatch(null); setOnlineOpponentName(MATCH_BOT_NAME);
    if (matchTimer.current) clearInterval(matchTimer.current);
    const generation = matchGeneration.current + 1; matchGeneration.current = generation;
    const board = createMatchBoard(matchSize);
    matchState.current = { score: 0, botScore: 0, running: true, size: matchSize, difficulty: matchDifficulty, round: 1, turn: 'player', movesLeft: MATCH_MOVES_PER_TURN, playerCharge: 0, botCharge: 0, playerHammer: true, playerShuffle: true, botHammer: true, botShuffle: true, trophies: matchState.current.trophies };
    matchBoardRef.current = board; matchSecondsRef.current = MATCH_TURN_SECONDS; matchLastMoveRef.current = Date.now(); matchBusy.current = false;
    setGemWinner(null); setMatchBoard(board); setMatchSelected(-1); setMatchCombo(0); setMatchMatched(new Set()); setMatchHint([]); setMatchHammerMode(false); setMatchRunning(true); syncMatchHud();
    setResult(`⚔ VORQYNE GEMSTORM párbaj: közös tábla, ${MATCH_ROUNDS} kör, körönként ${MATCH_MOVES_PER_TURN} lépés. Te kezdesz!`);
    matchTimer.current = setInterval(() => {
      const state = matchState.current;
      if (!state.running || generation !== matchGeneration.current) return;
      matchSecondsRef.current = Math.max(0, matchSecondsRef.current - 1); setMatchTime(matchSecondsRef.current);
      if (state.turn === 'player' && state.running && Date.now() - matchLastMoveRef.current > 9000 && !matchBusy.current) showMatchHint();
      if (matchSecondsRef.current <= 0 && state.turn === 'player' && !matchBusy.current) {
        setResult('⏱ Lejárt a köridőd, a bot jön a közös táblán.');
        finishMatchTurn('player', generation);
      }
    }, 1000);
  }
  async function tapGem(index: number) {
    if (onlineRef.current?.status === 'active') {
      const match = onlineRef.current;
      if (match.current_turn !== onlineUserRef.current || matchBusy.current) { if (match.current_turn !== onlineUserRef.current) setResult('Most az ellenfeled köre van a közös táblán.'); return; }
      if (matchHammerMode) { setMatchHammerMode(false); playGemSound('hammer'); showGemEffect('hammer'); await applyOnlineAction(current => gemstormHammer(current, index)); return; }
      if (matchSelected < 0) { setMatchSelected(index); return; }
      if (matchSelected === index) { setMatchSelected(-1); return; }
      const size = match.board_size; const a = matchSelected;
      if (Math.abs(Math.floor(a / size) - Math.floor(index / size)) + Math.abs((a % size) - (index % size)) !== 1) { setMatchSelected(index); return; }
      setMatchSelected(-1); setMatchHint([]);
      await applyOnlineAction(current => gemstormMove(current, a, index));
      return;
    }
    const state = matchState.current;
    if (!state.running || state.turn !== 'player' || matchBusy.current) return;
    const generation = matchGeneration.current;
    if (matchHammerMode) {
      if (!state.playerHammer) return;
      state.playerHammer = false; setMatchHammerMode(false); syncMatchHud(); matchBusy.current = true; playGemSound('hammer'); showGemEffect('hammer');
      const resolved = await clearMatchCells(new Set([index]), 'player', '🔨 Kalapács perk, lépés nélkül!');
      if (resolved.extraMove) { state.movesLeft += 1; syncMatchHud(); }
      matchBusy.current = false; return;
    }
    if (matchSelected < 0) { setMatchSelected(index); playGemSound('select'); return; }
    if (matchSelected === index) { setMatchSelected(-1); return; }
    const size = state.size;
    const a = matchSelected; const rowA = Math.floor(a / size); const colA = a % size;
    const rowB = Math.floor(index / size); const colB = index % size;
    if (Math.abs(rowA - rowB) + Math.abs(colA - colB) !== 1) { setMatchSelected(index); return; }
    matchBusy.current = true; setMatchSelected(-1); setMatchHint([]); matchLastMoveRef.current = Date.now();
    const before = matchBoardRef.current;
    const swapped = [...before]; [swapped[a], swapped[index]] = [swapped[index], swapped[a]];
    setMatchBoard(swapped); matchBoardRef.current = swapped; playGemSound('swap'); await sleep(200);
    if (!findMatches(swapped, size).size) { playGemSound('invalid');
      setMatchBoard(before); matchBoardRef.current = before; setResult('Ez a csere nem ad találatot, nem számít lépésnek. Próbálj másikat!');
      await sleep(180); matchBusy.current = false; return;
    }
    const resolved = await resolveMatch(swapped, 'player', index);
    setResult(`+${resolved.gained} pont${resolved.combo > 1 ? ` · Szuper kombó ×${resolved.combo}` : ''}${resolved.blueStars ? ` · +${resolved.blueStars} kék csillag a boosterhez` : ''}.`);
    await afterMatchMove('player', resolved.extraMove, generation);
    matchBusy.current = false;
  }

  const card = { backgroundColor: '#120826', borderRadius: 20, padding: 16, marginBottom: 12, shadowColor: '#7C3AED', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 } as const;
  const button = { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11, alignItems: 'center' as const };

  const infoPanel = (
        <LinearGradient colors={['#24103F', '#160B38', '#0B2A6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 16, marginBottom: 12 }}>
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>VORQYNE COIN egyenleg: {balance ?? '—'}</Text>
          <Text style={{ color: '#D8CFE8', marginTop: 5, lineHeight: 18 }}>Nincs tét: csak győztes és vesztes van, levonás nélkül. A győztes {MATCH_WINNER_REWARD} VORQYNE COIN-t kap, amiből boostert vehet. Pénzbeli értéke nincs.</Text>
          <Text style={{ color: '#FFD6F2', marginTop: 12, lineHeight: 19 }}>{result}</Text>
        </LinearGradient>
  );

  if (selectedGame === 'gemstorm') {
    // Fixed, non-scrollable game surface: the board is always rendered immediately.
    // (Previously the board only rendered when matchRunning, so before start the
    // options panels filled the scrollable screen and the game "disappeared".)
    const inventoryRows = BOOSTER_SHOP.some(b => (boosterInventory[b.id] || 0) > 0) ? 36 : 0;
    // Reserve measured from screenshot: header+status+VS+info+progress+BOOSTER BOLT row+PrimaryNav (64 high, bottom 30).
    const boardSide = Math.max(220, Math.min(windowWidth - 26, windowHeight - 468 - inventoryRows)); // nagyobb tábla, kompakt fejléc/VS/info mellett vágás nélkül
    const cell = boardSide / matchSize;
    const startChosen = () => { setGemOptionsOpen(false); if (gemOpponent === 'online') startOnlineMatch(); else startMatch(); };
    const optBtn = (active: boolean) => ({ flex: 1, borderRadius: 12, paddingVertical: 9, alignItems: 'center' as const, backgroundColor: active ? '#7C3AED' : '#24103F' });
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0B0530' }}>
        {/* Kozmikus háttér a látványterv szerint: mélylila-kék köd, csillagok, neon ívek */}
        <LinearGradient colors={['#1B0640', '#0B0530', '#071B4D', '#12042E']} locations={[0, 0.38, 0.72, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: -90, top: 60, width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(255,46,170,0.20)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: -100, top: 180, width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(37,99,235,0.24)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: -70, bottom: 90, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(124,58,237,0.22)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: -60, bottom: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(34,211,238,0.14)' }} />
        {Array.from({ length: 42 }, (_, i) => (
          <View key={`star-${i}`} pointerEvents="none" style={{ position: 'absolute', left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53 + 7) % 100}%`, width: i % 5 === 0 ? 3 : 2, height: i % 5 === 0 ? 3 : 2, borderRadius: 2, backgroundColor: i % 4 === 0 ? '#FF7AD7' : i % 4 === 1 ? '#7DD3FC' : 'rgba(255,255,255,0.85)', opacity: 0.35 + (i % 5) * 0.13 }} />
        ))}
        <View pointerEvents="none" style={{ position: 'absolute', left: -120, top: 150, width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(255,46,170,0.07)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: -130, top: 300, width: 320, height: 320, borderRadius: 160, backgroundColor: 'rgba(34,211,238,0.06)' }} />
        <View style={{ flex: 1, paddingHorizontal: 6, paddingTop: (Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 24) : 0) + 2, paddingBottom: 104 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <TouchableOpacity onPress={() => router.replace('/games' as any)} accessibilityRole="button" accessibilityLabel="Vissza a játékokhoz" style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#160B28', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="menu" size={22} color="white" /></TouchableOpacity>
            <View style={{ alignItems: 'center' }}>
              <View pointerEvents="none" style={{ position: 'absolute', width: 210, height: 62, borderRadius: 31, backgroundColor: 'rgba(124,58,237,0.28)', shadowColor: '#FF2EAA', shadowOpacity: 0.9, shadowRadius: 28, elevation: 4 }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><BrandMark size={36} /><Text style={{ color: 'white', fontSize: 25, lineHeight: 28, fontWeight: '900', letterSpacing: 1, textShadowColor: '#A78BFA', textShadowRadius: 16 }}>VORQYNE</Text><Text style={{ fontSize: 17 }}>💎</Text></View>
              <Text style={{ color: '#FF2EAA', fontSize: 22, lineHeight: 24, fontWeight: '900', fontStyle: 'italic', letterSpacing: 3, textShadowColor: '#FF2EAA', textShadowRadius: 20 }}>GEMSTORM</Text>
              <LinearGradient colors={['transparent', '#FF2EAA', '#22D3EE', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: 170, height: 2, borderRadius: 1, marginTop: 1 }} />
              <View style={{ backgroundColor: '#2A0A3D', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 2, marginTop: 2 }}><Text style={{ color: 'white', fontSize: 10, fontWeight: '900', letterSpacing: 2 }}>⚔ PÁRBAJ</Text></View>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity onPress={() => setGemOptionsOpen(true)} accessibilityRole="button" accessibilityLabel="GEMSTORM opciók megnyitása" style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(36,16,63,0.9)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="settings" size={20} color="white" /></TouchableOpacity>
              <TouchableOpacity onPress={() => setResult('Segítség: cserélj két szomszédos követ 3+ találatért. 4+ extra lépés és ✦ speciális kő. ⚡ Neon Vihar: leggyakoribb szín eltűnik, 6 kék ★ tölti. 🔨 Kalapács: egy kő. 🔀 Keverés: új tábla — lépés nélkül, meccsenként egyszer.')} accessibilityRole="button" accessibilityLabel="GEMSTORM segítség" style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(36,16,63,0.9)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 17 }}>?</Text></TouchableOpacity>
            </View>
          </View>
          <Text numberOfLines={2} adjustsFontSizeToFit style={{ color: '#FFD6F2', fontSize: 10, lineHeight: 12, minHeight: 15, fontWeight: '800', textAlign: 'center', marginTop: 2 }}>{queueing ? `🔎 Ellenfél keresése… ${queueSeconds} mp` : /Online hiba|Could not find|public\./.test(result) ? '⚔ Párbajra kész' : result}</Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 }}>
            <View style={{ width: '31%', alignItems: 'center' }}>
              <Animated.View style={{ transform: [{ scale: matchTurn === 'player' && matchRunning ? pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.09] }) : 1 }] }}>
                <Fireworks active={gemWinner === 'player'} />
                <Text style={{ position: 'absolute', top: -16, alignSelf: 'center', fontSize: 16, zIndex: 3 }}>👑</Text>
                <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
                  <LinearGradient colors={['#FF2EAA', '#7C3AED', '#22D3EE']} style={{ position: 'absolute', width: 64, height: 64, borderRadius: 32, shadowColor: '#FF2EAA', shadowOpacity: matchTurn === 'player' && matchRunning ? 1 : 0.65, shadowRadius: 16, elevation: 8 }} />
                  {/* Profilkép a saját keretével a kép körül, mint az adatlapon */}
                  <AvatarWithFrame size={58} uri={ownAvatarUrl} name="Te" userId={onlineUserId} frameId={ownFrameId} />
                </View>
              </Animated.View>
              <View style={{ backgroundColor: 'rgba(42,10,61,0.9)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 2, marginTop: 1 }}><Text style={{ color: 'white', fontWeight: '900' }}>Te</Text></View>
              <Text style={{ color: '#B9B0C9', fontSize: 10, fontWeight: '900' }}>LVL {1 + Math.floor(matchTrophies / 50)} · 🏆 {matchTrophies}</Text>
              <Text style={{ color: '#FF7AD7', fontSize: 17, fontWeight: '900' }}>◆ {matchScore.toLocaleString('hu-HU')}</Text>
              <View style={{ width: '86%', height: 5, borderRadius: 3, backgroundColor: '#2A0A3D', overflow: 'hidden' }}><View style={{ width: `${Math.min(100, (matchScore / MATCH_GOAL) * 100)}%`, height: '100%', backgroundColor: '#FF2EAA' }} /></View>
              <TouchableOpacity onPress={usePlayerBooster} disabled={!matchRunning || matchTurn !== 'player' || matchPlayerCharge < MATCH_BOOSTER_CHARGE} accessibilityRole="button" accessibilityLabel="Neon Vihar booster használata lépés nélkül"><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#F59E0B', fontSize: 10, fontWeight: '900', marginTop: 2 }}>🔥×{Math.max(1, matchCombo)} SOROZAT · <Text style={{ color: '#7DD3FC' }}>⚡★{matchPlayerCharge}/{MATCH_BOOSTER_CHARGE}</Text></Text></TouchableOpacity>
            </View>
            <View style={{ width: '34%', alignItems: 'center' }}>
              <Animated.View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: matchRunning && matchTime <= 10 ? '#3B0A1E' : '#0B1238', alignItems: 'center', justifyContent: 'center', shadowColor: matchRunning && matchTime <= 10 ? '#EF4444' : '#7C3AED', shadowOpacity: 0.9, shadowRadius: 14, elevation: 7, transform: [{ scale: matchRunning && matchTime <= 10 ? pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.13] }) : 1 }] }}>
                <Text style={{ color: matchRunning && matchTime <= 10 ? '#FCA5A5' : 'white', fontSize: 18, fontWeight: '900' }}>{String(Math.floor(matchTime / 60)).padStart(2, '0')}:{String(matchTime % 60).padStart(2, '0')}</Text>
                <Text numberOfLines={1} style={{ color: '#B9B0C9', fontSize: 7, fontWeight: '900' }}>HÁTRA VAN · {matchRound}/{MATCH_ROUNDS}</Text>
              </Animated.View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#24103F', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, marginTop: 5 }}>
                <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 22, height: 22 }} />
                <View><Text style={{ color: '#FF7AD7', fontSize: 8, fontWeight: '900' }}>GYŐZTES JUTALMA</Text><Text style={{ color: 'white', fontSize: 12, fontWeight: '900' }}>{MATCH_WINNER_REWARD} VORQYNE COIN</Text></View>
              </View>
              <Text style={{ color: 'white', fontSize: 20, fontWeight: '900', fontStyle: 'italic', textShadowColor: '#7C3AED', textShadowRadius: 10 }}>VS</Text>
              <Text style={{ color: matchTurn === 'player' ? '#FF7AD7' : '#7DD3FC', fontWeight: '900', fontSize: 11 }}>{matchRunning ? matchTurn === 'player' ? '▶ TE JÖSSZ' : `▶ ${onlineMatch ? onlineOpponentName : MATCH_BOT_NAME} JÖN` : 'GYŐZTES · VESZTES'}</Text>
            </View>
            <View style={{ width: '31%', alignItems: 'center' }}>
              <Animated.View style={{ transform: [{ scale: matchTurn === 'bot' && matchRunning ? pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.09] }) : 1 }] }}>
                <Fireworks active={gemWinner === 'bot'} />
                <Text style={{ position: 'absolute', top: -16, alignSelf: 'center', fontSize: 15, zIndex: 3 }}>💎</Text>
                <View style={{ width: 70, height: 70, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
                  <LinearGradient colors={['#22D3EE', '#2563EB', '#7C3AED']} style={{ position: 'absolute', width: 64, height: 64, borderRadius: 32, shadowColor: '#22D3EE', shadowOpacity: matchTurn === 'bot' && matchRunning ? 1 : 0.65, shadowRadius: 16, elevation: 8 }} />
                  {onlineMatch
                    ? <AvatarWithFrame size={58} uri={opponentAvatarUrl} name={onlineOpponentName} userId={onlineMatch.player1 === onlineUserId ? onlineMatch.player2 : onlineMatch.player1} frameId={opponentFrameId} />
                    : <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: '#071B3D', alignItems: 'center', justifyContent: 'center' }}><Text accessibilityLabel="Ellenfél avatar" style={{ fontSize: 28 }}>🤖</Text></View>}
                </View>
              </Animated.View>
              <View style={{ backgroundColor: 'rgba(7,27,61,0.9)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, marginTop: 1, maxWidth: '100%' }}><Text numberOfLines={1} style={{ color: 'white', fontWeight: '900' }}>{onlineMatch ? onlineOpponentName : gemOpponent === 'online' ? 'Online ellenfél' : MATCH_BOT_NAME}</Text></View>
              <Text style={{ color: '#B9B0C9', fontSize: 10, fontWeight: '900' }}>LVL 27 · 🛡 SZINT</Text>
              <Text style={{ color: '#7DD3FC', fontSize: 17, fontWeight: '900' }}>◆ {matchBotScore.toLocaleString('hu-HU')}</Text>
              <View style={{ width: '86%', height: 5, borderRadius: 3, backgroundColor: '#071B3D', overflow: 'hidden' }}><View style={{ width: `${Math.min(100, (matchBotScore / MATCH_GOAL) * 100)}%`, height: '100%', backgroundColor: '#22D3EE' }} /></View>
              <Text style={{ color: '#7DD3FC', fontSize: 12, fontWeight: '900' }}>★ {matchBotCharge}/{MATCH_BOOSTER_CHARGE}</Text>
            </View>
          </View>

          <LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ alignSelf: 'center', width: boardSide + 16, height: boardSide + 16, borderRadius: 24, padding: 4, marginTop: 5, shadowColor: '#FF2EAA', shadowOpacity: 0.95, shadowRadius: 26, elevation: 9 }}><LinearGradient colors={['#160B38', '#0B0530', '#071B3D']} style={{ flex: 1, borderRadius: 21, padding: 4 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: boardSide, height: boardSide }}>
              {matchBoard.map((value, index) => {
                const gem = gems[gemBase(value)]; const special = value >= 10;
                return (
                <TouchableOpacity key={index} onPress={() => tapGem(index)} accessibilityRole="button" accessibilityLabel={`${special ? 'Speciális kő' : 'Kő'} ${index + 1}`} style={{ width: cell, height: cell, padding: 2, opacity: matchMatched.has(index) ? 0.12 : 1, transform: [{ scale: matchMatched.has(index) ? 0.5 : matchSelected === index || matchHint.includes(index) ? 1.12 : 1 }] }}>
                  <GemCell value={value}><View style={{ flex: 1, borderRadius: matchSize === 9 ? 8 : 11, overflow: 'hidden', backgroundColor: 'rgba(22,11,56,0.85)', shadowColor: special || matchHint.includes(index) ? '#FFFFFF' : gem.colors[0], shadowOpacity: special || matchSelected === index || matchHint.includes(index) ? 0.95 : 0.45, shadowRadius: special || matchSelected === index || matchHint.includes(index) ? 12 : 5, elevation: 4 }}>
                    <Image source={gemstormGemArtwork[gemBase(value)] as any} resizeMode="cover" accessibilityLabel={special ? 'Speciális kő prémium 3D' : 'Prémium 3D kő'} style={{ width: '100%', height: '100%' }} />
                    {special && <Text style={{ position: 'absolute', right: 3, top: 1, color: 'white', fontSize: 14, fontWeight: '900' }}>✦</Text>}
                    {(matchSelected === index || matchHint.includes(index)) && <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.18)' }} />}
                  </View></GemCell>
                </TouchableOpacity>);
              })}
            </View>
            {gemEffect === 'booster' && <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: 70, backgroundColor: 'rgba(125,211,252,0.35)', transform: [{ translateX: effectAnim.interpolate({ inputRange: [0, 1], outputRange: [-80, boardSide] }) }, { skewX: '-18deg' }] }}><Text style={{ fontSize: 44, textAlign: 'center', marginTop: '120%' }}>⚡</Text></Animated.View>}
            {gemEffect === 'hammer' && <Animated.Text pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', top: '34%', fontSize: 64, opacity: effectAnim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: effectAnim.interpolate({ inputRange: [0, 1], outputRange: [-70, 30] }) }, { rotate: effectAnim.interpolate({ inputRange: [0, 1], outputRange: ['-35deg', '25deg'] }) }] }}>🔨</Animated.Text>}
            {gemEffect === 'shuffle' && <Animated.Text pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center', top: '38%', fontSize: 58, opacity: effectAnim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ rotate: effectAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }, { scale: effectAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.35, 0.9] }) }] }}>🔀✨</Animated.Text>}
            {matchCombo > 1 && <Animated.View style={{ position: 'absolute', right: 8, top: '38%', backgroundColor: '#2A0A3D', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, shadowColor: '#FF2EAA', shadowOpacity: 0.9, shadowRadius: 16, elevation: 8, transform: [{ rotate: '-6deg' }, { scale: comboAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>Szuper{'\n'}kombó! <Text style={{ color: '#F59E0B', fontSize: 20 }}>×{matchCombo} ⚡</Text></Text></Animated.View>}
            {!matchRunning && !queueing && <TouchableOpacity onPress={startChosen} accessibilityRole="button" accessibilityLabel="GEMSTORM párbaj indítása" style={{ position: 'absolute', alignSelf: 'center', top: '44%' }}><LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} style={{ borderRadius: 999, paddingHorizontal: 28, paddingVertical: 15 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 17 }}>⚔ Párbaj indítása</Text></LinearGradient></TouchableOpacity>}
          </LinearGradient></LinearGradient>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <View style={{ flex: 1, backgroundColor: 'rgba(58,12,82,0.88)', borderRadius: 15, padding: 6, shadowColor: '#FF2EAA', shadowOpacity: 0.45, shadowRadius: 10, elevation: 5 }}><Text style={{ color: '#FF7AD7', fontSize: 10, fontWeight: '900' }}>◎ CÉL</Text><Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>{MATCH_GOAL.toLocaleString('hu-HU')} pont</Text></View>
            <View style={{ flex: 1, backgroundColor: 'rgba(11,24,74,0.88)', borderRadius: 15, padding: 6, shadowColor: '#22D3EE', shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 }}><Text style={{ color: '#7DD3FC', fontSize: 10, fontWeight: '900' }}>⇄ LÉPÉS</Text><Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>{matchMovesLeft}/{MATCH_MOVES_PER_TURN} · {matchRound}. kör</Text></View>
            <View style={{ flex: 1.15, backgroundColor: 'rgba(46,16,82,0.88)', borderRadius: 15, padding: 6, shadowColor: '#7C3AED', shadowOpacity: 0.5, shadowRadius: 10, elevation: 5 }}><Text style={{ color: '#FF7AD7', fontSize: 10, fontWeight: '900' }}>🎁 JUTALOM</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>{MATCH_WINNER_REWARD} VORQYNE COIN</Text></View>
          </View>
          <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(22,11,40,0.8)', overflow: 'hidden', marginTop: 5 }}>
            <LinearGradient colors={['#FF2EAA', '#7C3AED', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${Math.min(100, Math.max(matchScore, matchBotScore) / MATCH_GOAL * 100)}%`, height: '100%' }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 6, flexWrap: 'nowrap', minHeight: 34 }}>
            <TouchableOpacity onPress={() => setBoosterShopOpen(true)} accessibilityRole="button" accessibilityLabel="BOOSTER BOLT megnyitása" style={{ borderRadius: 999, overflow: 'hidden', shadowColor: '#FF2EAA', shadowOpacity: 0.85, shadowRadius: 14, elevation: 8 }}>
              <LinearGradient colors={['#F59E0B', '#FF2EAA', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6 }}>
                <Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>🛒 BOOSTER BOLT</Text>
                <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 20, height: 20 }} />
                <Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>{shopCoins}</Text>
              </LinearGradient>
            </TouchableOpacity>
            {BOOSTER_SHOP.filter(b => (boosterInventory[b.id] || 0) > 0).map(b => (
              <TouchableOpacity key={b.id} onPress={() => useInventoryBooster(b.id)} accessibilityRole="button" accessibilityLabel={`${b.name} használata készletből, ${boosterInventory[b.id]} darab`} style={{ backgroundColor: '#24103F', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 }}>
                <Text style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>{b.icon} ×{boosterInventory[b.id]}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setMatchHammerMode(v => !v)} disabled={!matchRunning || matchTurn !== 'player' || !matchHammerReady} accessibilityRole="button" accessibilityLabel="Kalapács perk" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: matchHammerMode ? '#F59E0B' : '#24103F', alignItems: 'center', justifyContent: 'center', opacity: matchRunning && matchTurn === 'player' && matchHammerReady ? 1 : 0.4 }}><Text>🔨</Text></TouchableOpacity>
            <TouchableOpacity onPress={usePlayerShuffle} disabled={!matchRunning || matchTurn !== 'player' || !matchShuffleReady} accessibilityRole="button" accessibilityLabel="Keverés perk" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(36,16,63,0.9)', alignItems: 'center', justifyContent: 'center', opacity: matchRunning && matchTurn === 'player' && matchShuffleReady ? 1 : 0.4 }}><Text>🔀</Text></TouchableOpacity>
            <TouchableOpacity onPress={showMatchHint} disabled={!matchRunning || matchTurn !== 'player'} accessibilityRole="button" accessibilityLabel="AI tipp kérése" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(36,16,63,0.9)', alignItems: 'center', justifyContent: 'center', opacity: matchRunning && matchTurn === 'player' ? 1 : 0.4 }}><Text>💡</Text></TouchableOpacity>
            {queueing && <TouchableOpacity onPress={cancelOnlineQueue} accessibilityRole="button" accessibilityLabel="Ellenfélkeresés megszakítása" style={{ height: 38, borderRadius: 19, backgroundColor: '#3B0A2A', paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'white', fontWeight: '900' }}>Megszakítás</Text></TouchableOpacity>}
            {onlineMatch?.status === 'active' && <TouchableOpacity onPress={forfeitOnlineMatch} accessibilityRole="button" accessibilityLabel="Párbaj feladása" style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#3B0A2A', alignItems: 'center', justifyContent: 'center' }}><Text>🏳</Text></TouchableOpacity>}
          </View>
        </View>

        {boosterShopOpen && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(3,0,8,0.88)', justifyContent: 'center', paddingHorizontal: 12, paddingTop: 36, paddingBottom: 112 }}>
            <LinearGradient colors={['#3B0A4D', '#160B38', '#0B2A6B']} style={{ borderRadius: 26, padding: 16, maxHeight: '100%', shadowColor: '#FF2EAA', shadowOpacity: 0.85, shadowRadius: 30, elevation: 12 }}>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: 'white', fontSize: 20, fontWeight: '900' }}>🛒 BOOSTER BOLT</Text>
                <TouchableOpacity onPress={() => setBoosterShopOpen(false)} accessibilityRole="button" accessibilityLabel="Booster bolt bezárása"><Ionicons name="close" size={26} color="white" /></TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 8 }}>
                <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 34, height: 34 }} />
                <Text style={{ color: 'white', fontWeight: '900' }}>Bolt-coin: {shopCoins} · Egyenleg: {balance ?? '—'} VORQYNE COIN</Text>
              </View>
              <Text style={{ color: '#D8CFE8', fontSize: 12, marginTop: 4 }}>Nincs tét: a győztes 6 VORQYNE COIN-t nyer, abból vásárolhatsz boostert, nincs pénzbeli értéke.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12 }}>
                {BOOSTER_SHOP.map(item => (
                  <LinearGradient key={item.id} colors={['#2A0A4D', '#120826', '#0B1E4D']} style={{ width: '48.5%', borderRadius: 18, padding: 12, marginBottom: 10, shadowColor: '#FF2EAA', shadowOpacity: 0.55, shadowRadius: 16, elevation: 8 }}>
                    <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(124,58,237,0.35)', alignItems: 'center', justifyContent: 'center', shadowColor: '#22D3EE', shadowOpacity: 0.8, shadowRadius: 14, elevation: 6 }}><Text style={{ fontSize: 29 }}>{item.icon}</Text></View>
                    <Text style={{ color: 'white', fontWeight: '900', marginTop: 3 }}>{item.name}</Text>
                    <Text style={{ color: '#B9B0C9', fontSize: 11, lineHeight: 15, marginTop: 3, minHeight: 30 }}>{item.ability}</Text>
                    <Text style={{ color: '#7DD3FC', fontSize: 11, fontWeight: '900', marginTop: 3 }}>Készlet: {boosterInventory[item.id] || 0} db</Text>
                    <TouchableOpacity onPress={() => buyBooster(item.id)} accessibilityRole="button" accessibilityLabel={`${item.name} vásárlása ${item.price} VORQYNE COIN-ért`} style={{ marginTop: 8 }}>
                      <LinearGradient colors={['#F59E0B', '#FF2EAA', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 999, paddingVertical: 9, alignItems: 'center' }}>
                        <Text style={{ color: 'white', fontWeight: '900' }}>🪙 {item.price} · Vásárlás</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </LinearGradient>
                ))}
              </View>
              <Text style={{ color: '#B9B0C9', fontSize: 11, textAlign: 'center' }}>Használat: a tábla alatti készlet-gombokkal, saját körben. Online párbajban fair play miatt csak standard perkek.</Text>
              </ScrollView>
            </LinearGradient>
          </View>
        )}
        {gemOptionsOpen && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(3,0,8,0.82)', justifyContent: 'center', paddingHorizontal: 18 }}>
            <LinearGradient colors={['#24103F', '#160B38', '#0B2A6B']} style={{ borderRadius: 22, padding: 18 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>⚙ GEMSTORM opciók</Text>
                <TouchableOpacity onPress={() => setGemOptionsOpen(false)} accessibilityRole="button" accessibilityLabel="Opciók bezárása"><Ionicons name="close" size={26} color="white" /></TouchableOpacity>
              </View>
              <Text style={{ color: '#D8CFE8', fontSize: 12, marginTop: 6 }}>Egyenleg: {balance ?? '—'} VORQYNE COIN · pénzbeli értéke nincs</Text>
              <Text style={{ color: 'white', fontWeight: '800', marginTop: 14, marginBottom: 6 }}>Hányan játszanak?</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={() => setGemPlayers(2)} accessibilityRole="button" accessibilityState={{ selected: gemPlayers === 2 }} style={optBtn(gemPlayers === 2)}><Text style={{ color: 'white', fontWeight: '900' }}>2 játékos</Text></TouchableOpacity>
                <TouchableOpacity disabled accessibilityRole="button" accessibilityState={{ disabled: true }} style={{ ...optBtn(false), opacity: 0.45 }}><Text style={{ color: 'white', fontWeight: '900' }}>4 játékos · hamarosan</Text></TouchableOpacity>
              </View>
              <Text style={{ color: 'white', fontWeight: '800', marginTop: 14, marginBottom: 6 }}>Kivel játszol?</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={() => setGemOpponent('online')} accessibilityRole="button" accessibilityLabel="Online párbaj indítása valódi ellenfél ellen" accessibilityState={{ selected: gemOpponent === 'online' }} style={optBtn(gemOpponent === 'online')}><Text style={{ color: 'white', fontWeight: '900' }}>⚔ Online ellenfél</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setGemOpponent('bot')} accessibilityRole="button" accessibilityLabel="Gyakorlás bot ellen" accessibilityState={{ selected: gemOpponent === 'bot' }} style={optBtn(gemOpponent === 'bot')}><Text style={{ color: 'white', fontWeight: '900' }}>🤖 Bot</Text></TouchableOpacity>
              </View>
              {gemOpponent === 'bot' && <>
                <Text style={{ color: 'white', fontWeight: '800', marginTop: 14, marginBottom: 6 }}>Bot nehézsége</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>{MATCH_DIFFICULTIES.map(level => <TouchableOpacity key={level} onPress={() => setMatchDifficulty(level)} accessibilityRole="button" accessibilityState={{ selected: matchDifficulty === level }} style={optBtn(matchDifficulty === level)}><Text style={{ color: 'white', fontWeight: '900' }}>{level}</Text></TouchableOpacity>)}</View>
              </>}
              <Text style={{ color: '#FFD6F2', fontWeight: '800', marginTop: 14 }}>Nincs tét: csak győztes és vesztes. A győztes {MATCH_WINNER_REWARD} VORQYNE COIN-t kap boosterre.</Text>
              <Text style={{ color: 'white', fontWeight: '800', marginTop: 14, marginBottom: 6 }}>Tábla mérete</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>{MATCH_SIZES.map(size => <TouchableOpacity key={size} onPress={() => chooseMatchSize(size)} accessibilityRole="button" accessibilityState={{ selected: matchSize === size }} style={optBtn(matchSize === size)}><Text style={{ color: 'white', fontWeight: '900' }}>{size}×{size}</Text></TouchableOpacity>)}</View>
              <TouchableOpacity onPress={startChosen} disabled={matchRunning || queueing} accessibilityRole="button" accessibilityLabel="Párbaj indítása a beállított opciókkal" style={{ marginTop: 18, opacity: matchRunning || queueing ? 0.45 : 1 }}><LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} style={{ borderRadius: 999, paddingVertical: 15, alignItems: 'center' }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>{gemOpponent === 'online' ? '⚔ Online párbaj indítása' : '🤖 Gyakorlás bot ellen'}</Text></LinearGradient></TouchableOpacity>
            </LinearGradient>
          </View>
        )}
        <PrimaryNav />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#030008' }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: (Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 28) : 0) + 14, paddingBottom: 132 }} showsVerticalScrollIndicator={false}>
        {<>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => selectedGame ? router.replace('/games' as any) : router.back()} accessibilityRole="button" accessibilityLabel={selectedGame ? 'Vissza a játékokhoz' : 'Vissza'} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#160B28', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}><Ionicons name="chevron-back" size={23} color="white" /></TouchableOpacity>
            <BrandMark size={42} />
            <Text style={{ color: 'white', fontSize: 22, fontWeight: '900', marginLeft: 9 }}>VORQYNE</Text>
          </View>
          <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 54, height: 54 }} />
        </View>
        <Text style={{ color: 'white', fontSize: 30, fontWeight: '900' }}>{selectedCard ? selectedCard.title : 'Játékok'}</Text>
        <Text style={{ color: '#B9B0C9', fontSize: 13, marginTop: 3, marginBottom: 10 }}>{selectedCard ? selectedCard.subtitle : 'Egyetlen játék, prémium szinten.'} · Nincs tét, csak győztes és vesztes.</Text>
        </>}

        {!selectedGame && <Image source={gamesBannerArtwork as any} resizeMode="cover" accessibilityLabel="Játékok banner VORQYNE COIN-nal" style={{ width: '100%', height: 154, borderRadius: 18, marginBottom: 12 }} />}

        {!selectedGame && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {gameCards.map((game, index) => (
              <TouchableOpacity key={game.id} onPress={() => router.push(`/games?game=${game.id}` as any)} activeOpacity={0.92} accessibilityRole="button" accessibilityLabel={`${game.title} megnyitása külön oldalon`} style={{ width: index === gameCards.length - 1 ? '100%' : '48.5%', height: index < 2 ? 238 : 205, borderRadius: 20, overflow: 'hidden', marginBottom: 12, backgroundColor: '#120826', shadowColor: '#7C3AED', shadowOpacity: 0.4, shadowRadius: 16, elevation: 7 }}>
                <Image source={game.artwork as any} resizeMode="cover" accessibilityLabel={`${game.title} játékkép`} style={{ width: '100%', height: '100%' }} />
                <LinearGradient colors={['transparent', 'rgba(3,0,8,0.88)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14, paddingTop: 42 }}>
                  <Text style={{ color: 'white', fontSize: 18, fontWeight: '900' }}>{game.title}</Text>
                  <Text style={{ color: '#E9DFF7', fontSize: 12, marginTop: 3 }}>{game.subtitle}</Text>
                  <Text style={{ color: '#FF7AD7', fontSize: 13, fontWeight: '900', marginTop: 7 }}>▶ Párbaj megnyitása</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        )}


        {selectedGame === 'futam' && (<>
          {infoPanel}
        <View style={{...card,overflow:'hidden',padding:0}}>
          <View style={{padding:16,paddingBottom:8}}>
            <Text style={{color:'white',fontSize:22,fontWeight:'900'}}>🏃 VORQYNE Futam</Text>
            <Text style={{color:'#B9B0C9',marginTop:5}}>Valósághű futó karakter: mozog a lába, keze és teste. Ugrás, csúszás, akadályok és VORQYNE COIN gyűjtés.</Text>
            <Text style={{color:'#FFD6F2',fontWeight:'900',marginTop:8}}>Pont: {runnerScore} · 🪙 {runnerCoins} VORQYNE COIN </Text>
          </View>
          <TouchableOpacity activeOpacity={1} onPress={runnerJump} accessibilityRole="button" accessibilityLabel="VORQYNE Futam ugrás" style={{height:250,backgroundColor:'#070218',overflow:'hidden'}}>
            <LinearGradient colors={['#160B38','#0B2A6B','#030008']} style={{position:'absolute',left:0,right:0,top:0,bottom:0}} />
            {[0,1,2,3,4,5].map(i=><View key={i} style={{position:'absolute',left:((i*83-(runnerScore*2)%83)+360)%360,bottom:42,width:42,height:72+((i*37)%70),borderTopLeftRadius:8,borderTopRightRadius:8,backgroundColor:i%2?'#24103F':'#160B38',opacity:.9}} />)}
            <View style={{position:'absolute',left:0,right:0,bottom:34,height:4,backgroundColor:'#FF2EAA'}} />
            <View style={{position:'absolute',left:0,right:0,bottom:0,height:34,backgroundColor:'#120826'}} />
            {runnerObjects.map(o=>o.kind==='coin'
              ? <Image key={o.id} source={vorqyneCoinArtwork as any} resizeMode="contain" style={{position:'absolute',left:o.x,bottom:92,width:34,height:34}} />
              : o.kind==='barrier'
              ? <View key={o.id} style={{position:'absolute',left:o.x,bottom:38,width:34,height:52,borderRadius:8,backgroundColor:'#FF2EAA',alignItems:'center',justifyContent:'center'}}><Text style={{color:'white',fontWeight:'900'}}>⚠</Text></View>
              : <View key={o.id} style={{position:'absolute',left:o.x,bottom:112,width:44,height:42,borderRadius:10,backgroundColor:'#2563EB',alignItems:'center',justifyContent:'center'}}><Text style={{color:'white',fontWeight:'900',fontSize:11}}>VORQYNE</Text></View>)}
            <Image source={runnerFrames[runnerFrame] as any} resizeMode="contain" accessibilityLabel="Valósághű futó karakter mozgó lábakkal kezekkel és testtel" style={{position:'absolute',left:28,bottom:30+runnerY,width:92,height:184,transform:[{rotate:runnerSlide>0?'-24deg':runnerY>0?'-6deg':'0deg'},{scaleY:runnerSlide>0?.68:1}]}} />
            {!runnerOn&&<View style={{position:'absolute',left:0,right:0,top:92,alignItems:'center'}}><LinearGradient colors={['#FF2EAA','#7C3AED','#2563EB']} style={{borderRadius:999,paddingHorizontal:24,paddingVertical:13}}><Text style={{color:'white',fontWeight:'900',fontSize:17}}>▶ Futam indítása</Text></LinearGradient></View>}
          </TouchableOpacity>
          <View style={{flexDirection:'row',gap:10,padding:14}}>
            <TouchableOpacity onPress={runnerJump} style={{flex:1}} accessibilityRole="button" accessibilityLabel="Ugrás"><LinearGradient colors={['#FF2EAA','#7C3AED']} style={{...button,paddingVertical:16}}><Text style={{color:'white',fontWeight:'900',fontSize:17}}>⬆ Ugrás</Text></LinearGradient></TouchableOpacity>
            <TouchableOpacity onPress={runnerDuck} style={{flex:1}} accessibilityRole="button" accessibilityLabel="Csúszás"><LinearGradient colors={['#2563EB','#22D3EE']} style={{...button,paddingVertical:16}}><Text style={{color:'white',fontWeight:'900',fontSize:17}}>⬇ Csúszás</Text></LinearGradient></TouchableOpacity>
          </View>
        </View>

        </>)}

        {selectedGame === 'reakcio' && (<>
          {infoPanel}
        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>⚡ Reakció párbaj</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>Bot ellen, ki koppint gyorsabban a jelre?</Text>
          <TouchableOpacity onPress={tapReaction} accessibilityRole="button" accessibilityLabel="Reakció párbaj">
            <LinearGradient colors={reactionState === 'ready' ? ['#22C55E', '#16A34A'] : ['#FF2EAA', '#7C3AED']} style={{ ...button, paddingVertical: 18 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 17 }}>{reactionState === 'ready' ? 'KOPPINTS MOST!' : reactionState === 'waiting' ? 'Várj…' : 'Indítás'}</Text></LinearGradient>
          </TouchableOpacity>
        </View>

        </>)}

        {selectedGame === 'kviz' && (<>
          {infoPanel}
        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>🧠 VORQYNE Kvíz</Text>
          {!quizStarted ? <>
            <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>5 kérdés bot ellen.</Text>
            <TouchableOpacity onPress={() => { setQuizStarted(true); setQuizIndex(0); setQuizScore(0); }}><LinearGradient colors={['#FF2EAA', '#2563EB']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>Kvíz indítása</Text></LinearGradient></TouchableOpacity>
          </> : <>
            <Text style={{ color: '#FF7AD7', fontWeight: '800', marginTop: 8 }}>{quizIndex + 1}/{questions.length} kérdés</Text>
            <Text style={{ color: 'white', fontSize: 16, fontWeight: '800', marginVertical: 10 }}>{questions[quizIndex].q}</Text>
            {questions[quizIndex].a.map((answer, index) => <TouchableOpacity key={answer} onPress={() => answerQuiz(index)} style={{ backgroundColor: '#24103F', borderRadius: 14, padding: 13, marginBottom: 8 }}><Text style={{ color: 'white', fontWeight: '700' }}>{answer}</Text></TouchableOpacity>)}
          </>}
        </View>

        </>)}

        {selectedGame === 'koppintas' && (<>
          {infoPanel}
        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>👆 Koppintás párbaj</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>5 másodperc, bot ellen. Koppintásaid: {tapCount}</Text>
          <TouchableOpacity onPress={() => tapRunning ? setTapCount(value => value + 1) : startTap()} accessibilityRole="button" accessibilityLabel="Koppintás párbaj">
            <LinearGradient colors={['#7C3AED', '#2563EB']} style={{ ...button, paddingVertical: 18 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 17 }}>{tapRunning ? `KOPPINTS! ${tapCount}` : 'Indítás'}</Text></LinearGradient>
          </TouchableOpacity>
        </View>

        </>)}

        {selectedGame === 'memoria' && (<>
          {infoPanel}
        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>🎨 Memória színek</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>Jegyezd meg és ismételd az 5 szín sorrendjét.</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
            {memoryColors.map((color, index) => <TouchableOpacity key={color} onPress={() => tapMemory(index)} accessibilityRole="button" accessibilityLabel={`Memória szín ${index + 1}`} style={{ flex: 1, height: 64, borderRadius: 18, backgroundColor: color, opacity: highlight === index ? 1 : 0.45, transform: [{ scale: highlight === index ? 1.08 : 1 }] }} />)}
          </View>
          <TouchableOpacity onPress={startMemory}><LinearGradient colors={['#FF2EAA', '#7C3AED']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>Sorrend mutatása</Text></LinearGradient></TouchableOpacity>
        </View>

        </>)}

        {selectedGame === 'erme-kocka' && (<>
          {infoPanel}
        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>🪙 Érme és kocka</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>Gyors párbaj bot ellen, tét nélkül.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {['Fej', 'Írás'].map(choice => <TouchableOpacity key={choice} onPress={() => coinFlip(choice)} style={{ flex: 1 }}><LinearGradient colors={['#F59E0B', '#FF2EAA']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>{choice}</Text></LinearGradient></TouchableOpacity>)}
            <TouchableOpacity onPress={dice} style={{ flex: 1 }}><LinearGradient colors={['#2563EB', '#22D3EE']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>🎲 Kocka</Text></LinearGradient></TouchableOpacity>
          </View>
        </View>

        </>)}

      </ScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
