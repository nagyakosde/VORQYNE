import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Image, Platform, StatusBar, useWindowDimensions, Animated, Easing, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { createVideoPlayer } from 'expo-video';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BrandMark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { gemstormCardArtwork } from '@/components/GameCardArtwork';
import { vorqyneCoinArtwork } from '@/components/GamesArtwork';
import { gemstormGemArtwork } from '@/components/GemstormGemArtwork';
import { gemstormSounds } from '@/components/GemstormSounds';
import { supabase } from './supabase';
import { MATCH_SIZE, createBoard, trySwap, bestMove, shuffleBoard, collapse, largestConnectedGroup, baseGem, type Board } from './lib/match3Engine';

// Új GEMSTORM: a régi rétegelt képernyő törölve. Ingyenes nyílt match-3
// motor (lib/match3Engine.ts, MIT-elv) + egyetlen élő VORQYNE felület az
// illusztráció arányaival, duplikáció nélkül, előre nincs keret beállítva sehova.
// Nincs tét: csak győztes és vesztes, a győztes 6 VORQYNE COIN-t nyer.
const MATCH_ROUNDS = 4;
const MATCH_MOVES_PER_TURN = 2;
const MATCH_TURN_SECONDS = 30;
const MATCH_GOAL = 2500;
const MATCH_WINNER_REWARD = 6;
const BOOSTER_SHOP = [
  { id: 'hammer', icon: '🔨', name: 'Kalapács', price: 5, ability: 'Egy kiválasztott követ összetör, lépés nélkül.' },
  { id: 'shuffle', icon: '🔀', name: 'Keverés', price: 5, ability: 'Újrakeveri a táblát, lépés nélkül.' },
  { id: 'extra_time', icon: '⏰', name: '+15 másodperc', price: 6, ability: '15 másodperccel több köridő.' },
  { id: 'extra_move', icon: '✨', name: 'Extra lépés', price: 8, ability: '+1 lépés az aktuális körben.' },
  { id: 'storm', icon: '⚡', name: 'Neon Vihar töltés', price: 10, ability: 'Azonnal feltölti a Neon Vihar boostert.' },
] as const;
type BoosterId = typeof BOOSTER_SHOP[number]['id'];
const gameCards = [
  { id: 'gemstorm', title: 'VORQYNE GEMSTORM', sub: 'Kőpárosító párbaj · 4 kör · közös tábla', artwork: gemstormCardArtwork },
] as const;
function playGemSound(name: string) {
  try { const player: any = createVideoPlayer({ uri: gemstormSounds[name] } as any); player.volume = 1; player.play(); setTimeout(() => { try { player.release?.(); } catch {} }, 6000); } catch {}
}
function GemCell({ value, selected, size, onPress }: { value: number; selected: boolean; size: number; onPress: () => void }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => { anim.setValue(0); Animated.spring(anim, { toValue: 1, friction: 6, tension: 110, useNativeDriver: true }).start(); }, [value]);
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Gyémánt"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? 'rgba(255,46,170,0.28)' : 'rgba(10,6,38,0.55)', borderRadius: 8 }}>
      <Animated.View style={{ alignItems: 'center', justifyContent: 'center', opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] }}>
        <Image source={gemstormGemArtwork[baseGem(value)] as any} resizeMode="contain" style={{ width: size - 6, height: size - 6 }} />
      </Animated.View>
    </TouchableOpacity>
  );
}
function Fireworks({ active }: { active: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (!active) return; anim.setValue(0); const loop = Animated.loop(Animated.timing(anim, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true })); loop.start(); return () => loop.stop(); }, [active]);
  if (!active) return null;
  const colors = ['#FF2EAA', '#F59E0B', '#22D3EE', '#A78BFA', '#22C55E', '#FF7AD7'];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -56, right: -56, top: -56, bottom: -56, zIndex: 0, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 36 }, (_, i) => { const angle = (i / 36) * Math.PI * 2; const dist = 46 + (i % 3) * 20;
        return <Animated.View key={i} style={{ position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: colors[i % colors.length], shadowColor: colors[i % colors.length], shadowOpacity: 1, shadowRadius: 8, opacity: anim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist] }) }] }} />; })}
    </View>
  );
}
const STARS = Array.from({ length: 70 }, (_, i) => ({ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, s: 1 + (i % 3), o: 0.25 + (i % 5) * 0.14 }));

export default function GamesScreen() {
  const params = useLocalSearchParams<{ game?: string }>();
  const selectedGame = params.game === 'gemstorm' ? 'gemstorm' : null;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [board, setBoard] = useState<Board>(() => createBoard());
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState<'me' | 'bot'>('me');
  const [round, setRound] = useState(1);
  const [movesLeft, setMovesLeft] = useState(MATCH_MOVES_PER_TURN);
  const [seconds, setSeconds] = useState(MATCH_TURN_SECONDS);
  const [myScore, setMyScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [stars, setStars] = useState(0);
  const [status, setStatus] = useState('Párbajra kész · nincs tét, csak győztes és vesztes');
  const [winner, setWinner] = useState<'me' | 'bot' | 'draw' | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [shopCoins, setShopCoins] = useState(0);
  const [inventory, setInventory] = useState<Record<string, number>>({});
  const [hammerArmed, setHammerArmed] = useState(false);
  const [me, setMe] = useState<{ id?: string; uri?: string | null; frameId?: string | null; name?: string }>({});
  const stateRef = useRef({ board, turn, round, movesLeft, myScore, botScore, playing, busy });
  stateRef.current = { board, turn, round, movesLeft, myScore, botScore, playing, busy };
  useEffect(() => { (async () => { try {
    const coins = await AsyncStorage.getItem('@vorqyne/gemstorm-shop-coins');
    const inv = await AsyncStorage.getItem('@vorqyne/gemstorm-inventory');
    if (coins) setShopCoins(Number(coins) || 0);
    if (inv) setInventory(JSON.parse(inv));
    const { data } = await supabase.auth.getUser();
    if (data.user) { const { data: profile } = await supabase.from('profiles').select('avatar_url,frame_id,username').eq('id', data.user.id).maybeSingle();
      setMe({ id: data.user.id, uri: (profile as any)?.avatar_url || null, frameId: (profile as any)?.frame_id || null, name: (profile as any)?.username || 'Te' }); }
  } catch {} })(); }, []);
  const persistCoins = useCallback((value: number) => { setShopCoins(value); AsyncStorage.setItem('@vorqyne/gemstorm-shop-coins', String(value)).catch(() => {}); }, []);
  const persistInventory = useCallback((value: Record<string, number>) => { setInventory(value); AsyncStorage.setItem('@vorqyne/gemstorm-inventory', JSON.stringify(value)).catch(() => {}); }, []);
  const finish = useCallback((mine: number, bots: number) => {
    setPlaying(false);
    const result = mine === bots ? 'draw' : mine > bots ? 'me' : 'bot';
    setWinner(result);
    if (result === 'me') { playGemSound('youWin'); playGemSound('fireworks'); persistCoins(shopCoins + MATCH_WINNER_REWARD); setStatus(`🏆 Te nyertél! ${mine} – ${bots} · +${MATCH_WINNER_REWARD} VORQYNE COIN`); }
    else if (result === 'draw') setStatus(`Döntetlen ${mine} – ${bots} · nincs coinmozgás`);
    else setStatus(`Vesztettél ${mine} – ${bots} · a győztes a Neon Bot`);
  }, [persistCoins, shopCoins]);
  const advance = useCallback((mine: number, bots: number, nextBoard: Board, extraMove: boolean) => {
    const s = stateRef.current;
    setBoard(nextBoard); setMyScore(mine); setBotScore(bots);
    const left = extraMove ? s.movesLeft : s.movesLeft - 1;
    if (left > 0) { setMovesLeft(left); setSeconds(MATCH_TURN_SECONDS); return; }
    if (s.turn === 'me') { setTurn('bot'); setMovesLeft(MATCH_MOVES_PER_TURN); setSeconds(MATCH_TURN_SECONDS); setStatus('Neon Bot lép…'); return; }
    if (s.round >= MATCH_ROUNDS) { finish(mine, bots); return; }
    setRound(s.round + 1); setTurn('me'); setMovesLeft(MATCH_MOVES_PER_TURN); setSeconds(MATCH_TURN_SECONDS); setStatus(`${s.round + 1}. kör · te lépsz`);
  }, [finish]);
  const applyResult = useCallback((who: 'me' | 'bot', result: { board: Board; score: number; combo: number; blueStars: number; extraMove: boolean }) => {
    const s = stateRef.current;
    setCombo(result.combo);
    if (who === 'me') setStars(v => Math.min(6, v + result.blueStars));
    if (result.combo >= 3) playGemSound('amazing'); else if (result.combo >= 2) playGemSound('superCombo'); else playGemSound('match');
    if (result.extraMove) setStatus('Négyes találat · extra lépés!');
    advance(who === 'me' ? s.myScore + result.score : s.myScore, who === 'bot' ? s.botScore + result.score : s.botScore, result.board, result.extraMove);
  }, [advance]);
  const botTurn = useCallback(async () => {
    setBusy(true);
    await new Promise(r => setTimeout(r, 650));
    const s = stateRef.current;
    const move = bestMove(s.board);
    setBusy(false);
    if (!move) { const shuffled = shuffleBoard(s.board); advance(s.myScore, s.botScore, shuffled, false); return; }
    playGemSound('swap');
    const result = trySwap(s.board, move[0], move[1]);
    if (result) applyResult('bot', result);
  }, [advance, applyResult]);
  useEffect(() => { if (playing && turn === 'bot' && !busy && !winner) botTurn(); }, [playing, turn, busy, winner, movesLeft, round]);
  useEffect(() => {
    if (!playing || winner) return;
    const timer = setInterval(() => { setSeconds(v => {
      if (v <= 11 && v > 1) playGemSound('tick');
      if (v === 11) playGemSound('hurryUp');
      if (v <= 1) { const s = stateRef.current;
        if (s.turn === 'me' && !s.busy) { setStatus('Lejárt az idő · Neon Bot lép'); setTurn('bot'); setMovesLeft(MATCH_MOVES_PER_TURN); }
        return MATCH_TURN_SECONDS; }
      return v - 1; }); }, 1000);
    return () => clearInterval(timer);
  }, [playing, winner]);
  const start = () => { setBoard(createBoard()); setSelected(null); setMyScore(0); setBotScore(0); setCombo(0); setStars(0); setRound(1); setTurn('me'); setMovesLeft(MATCH_MOVES_PER_TURN); setSeconds(MATCH_TURN_SECONDS); setWinner(null); setPlaying(true); setStatus('1. kör · te lépsz · közös tábla'); playGemSound('select'); };
  const tapGem = (index: number) => {
    if (!playing || busy || turn !== 'me' || winner) return;
    if (hammerArmed) { setHammerArmed(false); playGemSound('hammer'); setBoard(collapse(board, new Set([index]))); setMyScore(v => v + 50); setStatus('Kalapács · egy kő összetörve'); return; }
    if (selected === null) { setSelected(index); playGemSound('select'); return; }
    if (selected === index) { setSelected(null); return; }
    const result = trySwap(board, selected, index); setSelected(null);
    if (!result) { playGemSound('invalid'); setStatus('Csak szomszédos köveket cserélhetsz, találattal'); return; }
    playGemSound('swap'); applyResult('me', result);
  };
  const useStorm = () => {
    if (!playing || turn !== 'me' || busy || stars < 6) return;
    playGemSound('booster'); setStars(0);
    const group = largestConnectedGroup(board);
    setBoard(collapse(board, group)); setMyScore(v => v + group.size * 50);
    setStatus(`Neon Vihar · legnagyobb összefüggő csoport (${group.size} kő)`);
  };
  const buyBooster = (id: BoosterId, price: number) => {
    if (shopCoins < price) { setStatus('Nincs elég VORQYNE COIN · nyerj párbajt boosterre'); return; }
    persistCoins(shopCoins - price); persistInventory({ ...inventory, [id]: (inventory[id] || 0) + 1 }); playGemSound('select');
  };
  const useInventoryBooster = (id: BoosterId) => {
    if (!inventory[id] || !playing || turn !== 'me') return;
    persistInventory({ ...inventory, [id]: inventory[id] - 1 });
    if (id === 'hammer') { setHammerArmed(true); setStatus('Kalapács · koppints egy kőre'); }
    if (id === 'shuffle') { playGemSound('shuffle'); setBoard(shuffleBoard(board)); }
    if (id === 'extra_time') setSeconds(v => v + 15);
    if (id === 'extra_move') setMovesLeft(v => v + 1);
    if (id === 'storm') setStars(6);
    setShopOpen(false);
  };
  const boardSide = Math.min(windowWidth - 28, windowHeight - 478);
  const cell = Math.floor(boardSide / MATCH_SIZE);
  const boardW = cell * MATCH_SIZE;
  const timeText = `00:${String(seconds).padStart(2, '0')}`;
  const progress = Math.min(1, Math.max(myScore, botScore) / MATCH_GOAL);

  if (selectedGame !== 'gemstorm') {
    return (
      <View style={{ flex: 1, backgroundColor: '#05040D' }}>
        <StatusBar barStyle="light-content" />
        <LinearGradient colors={['#160A33', '#05040D', '#071A33']} style={{ flex: 1, paddingHorizontal: 18, paddingTop: Platform.OS === 'ios' ? 58 : 42, paddingBottom: 112 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <BrandMark size={44} />
            <View>
              <Text style={{ color: 'white', fontSize: 26, fontWeight: '900' }}>VORQYNE <Text style={{ color: '#FF2EAA' }}>Játékok</Text></Text>
              <Text style={{ color: '#CDBFE8', fontSize: 12 }}>Egyetlen játék, prémium szinten.</Text>
            </View>
          </View>
          {gameCards.map(game => (
            <TouchableOpacity key={game.id} onPress={() => router.push(`/games?game=${game.id}` as any)} activeOpacity={0.88}
              style={{ marginTop: 22, borderRadius: 26, overflow: 'hidden', backgroundColor: '#120E24', shadowColor: '#FF2EAA', shadowOpacity: 0.55, shadowRadius: 22, elevation: 10 }}>
              <Image source={game.artwork as any} resizeMode="cover" style={{ width: '100%', height: 330 }} />
              <View style={{ padding: 16 }}>
                <Text style={{ color: 'white', fontSize: 22, fontWeight: '900' }}>{game.title}</Text>
                <Text style={{ color: '#CDBFE8', marginTop: 4 }}>{game.sub}</Text>
                <Text style={{ color: '#FF8AD9', fontWeight: '900', marginTop: 10 }}>▶ Párbaj megnyitása</Text>
              </View>
            </TouchableOpacity>
          ))}
        </LinearGradient>
        <PrimaryNav />
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: '#05040D' }}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#1B0640', '#07031F', '#031A3D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
        {STARS.map((s, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', left: s.left as any, top: s.top as any, width: s.s, height: s.s, borderRadius: 3, backgroundColor: 'white', opacity: s.o }} />)}
        <View style={{ flex: 1, paddingHorizontal: 12, paddingTop: Platform.OS === 'ios' ? 50 : 34, paddingBottom: 104, alignItems: 'center' }}>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <TouchableOpacity onPress={() => router.replace('/games' as any)} accessibilityLabel="Vissza a játékokhoz" style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(20,10,45,0.85)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="menu" size={20} color="white" />
            </TouchableOpacity>
            <View style={{ alignItems: 'center', marginTop: -4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <BrandMark size={46} />
                <Text style={{ color: 'white', fontSize: 31, fontWeight: '900', letterSpacing: 1, textShadowColor: '#7C3AED', textShadowRadius: 16 }}>VORQYNE</Text>
              </View>
              <Text style={{ color: '#FF2EAA', fontSize: 25, fontWeight: '900', fontStyle: 'italic', marginTop: -8, marginLeft: 54, textShadowColor: '#FF2EAA', textShadowRadius: 16 }}>GEMSTORM 💎</Text>
              <View style={{ marginTop: 2, paddingHorizontal: 14, paddingVertical: 3, borderRadius: 99, backgroundColor: 'rgba(30,10,60,0.9)' }}>
                <Text style={{ color: 'white', fontSize: 11, fontWeight: '900', letterSpacing: 2 }}>⚔ PÁRBAJ</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => setHelpOpen(v => !v)} accessibilityLabel="Segítség" style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(20,10,45,0.85)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: 'white', fontWeight: '900' }}>?</Text>
            </TouchableOpacity>
          </View>
          {helpOpen && <Text style={{ color: '#E9DFFB', fontSize: 12, textAlign: 'center', marginTop: 6 }}>Cserélj szomszédos köveket 3+ találatért. 4 kör, körönként 2 lépés. Nincs tét: csak győztes és vesztes, a győztes 6 VORQYNE COIN-t nyer boosterre.</Text>}
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 8 }}>
            <View style={{ width: 104, alignItems: 'center' }} accessibilityLabel="Saját profilkép helye">
              <View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}>
                <Fireworks active={winner === 'me'} />
                <View style={{ zIndex: 1 }}><AvatarWithFrame size={56} uri={me.uri} userId={me.id} frameId={me.frameId} name={me.name} /></View>
              </View>
              <View style={{ backgroundColor: 'rgba(25,8,50,0.92)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 3, marginTop: -6 }}>
                <Text numberOfLines={1} style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>Te</Text>
                <Text style={{ color: '#CDBFE8', fontSize: 10, textAlign: 'center' }}>LVL 1</Text>
              </View>
              <Text style={{ color: '#FF8AD9', fontWeight: '900', fontSize: 17, marginTop: 3 }}>◆ {myScore}</Text>
              <View style={{ width: 92, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 2 }}>
                <View style={{ width: `${Math.min(100, myScore / MATCH_GOAL * 100)}%`, height: 5, borderRadius: 3, backgroundColor: '#FF2EAA' }} />
              </View>
              <Text style={{ color: '#F59E0B', fontSize: 11, fontWeight: '800', marginTop: 3 }}>🔥 SOROZAT x{Math.max(1, combo)} · ⚡★ {stars}/6</Text>
            </View>
            <View style={{ alignItems: 'center', width: 118 }}>
              <LinearGradient colors={seconds <= 10 && playing ? ['#EF4444', '#7C3AED'] : ['#FF2EAA', '#7C3AED', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={{ width: 72, height: 72, borderRadius: 36, padding: 4, shadowColor: '#FF2EAA', shadowOpacity: 0.8, shadowRadius: 18, elevation: 10 }}>
                <View style={{ flex: 1, borderRadius: 33, backgroundColor: '#0A0524', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: 'white', fontSize: 20, fontWeight: '900' }}>{timeText}</Text>
                  <Text style={{ color: '#CDBFE8', fontSize: 9, fontWeight: '800' }}>HÁTRA VAN · {round}/{MATCH_ROUNDS}</Text>
                </View>
              </LinearGradient>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(25,8,50,0.94)', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5, marginTop: 6 }}>
                <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 24, height: 24 }} />
                <View>
                  <Text style={{ color: '#FF8AD9', fontSize: 9, fontWeight: '900' }}>GYŐZTES JUTALMA</Text>
                  <Text numberOfLines={1} style={{ color: 'white', fontSize: 12, fontWeight: '900' }}>6 VORQYNE COIN</Text>
                </View>
              </View>
              <Text style={{ color: 'white', fontSize: 24, fontWeight: '900', fontStyle: 'italic', textShadowColor: '#FF2EAA', textShadowRadius: 12, marginTop: 2 }}>VS</Text>
              <Text style={{ color: '#FF8AD9', fontSize: 10, fontWeight: '900' }}>GYŐZTES · VESZTES</Text>
            </View>
            <View style={{ width: 104, alignItems: 'center' }} accessibilityLabel="Ellenfél profilkép helye">
              <View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}>
                <Fireworks active={winner === 'bot'} />
                <View style={{ zIndex: 1, width: 56, height: 56, borderRadius: 28, backgroundColor: '#071A33', alignItems: 'center', justifyContent: 'center', shadowColor: '#22D3EE', shadowOpacity: 0.9, shadowRadius: 16, elevation: 8 }}>
                  <Text style={{ fontSize: 28 }}>🤖</Text>
                </View>
              </View>
              <View style={{ backgroundColor: 'rgba(8,25,55,0.92)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 3, marginTop: -6 }}>
                <Text numberOfLines={1} style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>Neon Bot</Text>
                <Text style={{ color: '#BFE3FF', fontSize: 10, textAlign: 'center' }}>LVL 27</Text>
              </View>
              <Text style={{ color: '#7DD3FC', fontWeight: '900', fontSize: 17, marginTop: 3 }}>◆ {botScore}</Text>
              <View style={{ width: 92, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 2 }}>
                <View style={{ width: `${Math.min(100, botScore / MATCH_GOAL * 100)}%`, height: 5, borderRadius: 3, backgroundColor: '#22D3EE' }} />
              </View>
              <Text style={{ color: '#7DD3FC', fontSize: 11, fontWeight: '800', marginTop: 3 }}>🛡 SZINT</Text>
            </View>
          </View>
          <Text numberOfLines={1} style={{ color: '#E9DFFB', fontSize: 12, fontWeight: '700', marginTop: 6 }}>{status}</Text>
          <LinearGradient colors={['#FF2EAA', '#7C3AED', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ marginTop: 6, padding: 3, borderRadius: 20, shadowColor: '#7C3AED', shadowOpacity: 0.9, shadowRadius: 24, elevation: 12 }}>
            <View style={{ width: boardW, height: boardW, borderRadius: 17, backgroundColor: 'rgba(5,2,24,0.92)', flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden' }}>
              {board.map((value, index) => <GemCell key={index} value={value} size={cell} selected={selected === index} onPress={() => tapGem(index)} />)}
              {combo >= 2 && playing && (
                <View pointerEvents="none" style={{ position: 'absolute', right: 8, top: '34%', backgroundColor: 'rgba(60,5,55,0.94)', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, shadowColor: '#FF2EAA', shadowOpacity: 1, shadowRadius: 16, elevation: 10 }}>
                  <Text style={{ color: 'white', fontWeight: '900', fontStyle: 'italic' }}>Szuper kombó! x{combo} ⚡</Text>
                </View>
              )}
            </View>
          </LinearGradient>
          <View style={{ width: '100%', flexDirection: 'row', gap: 8, marginTop: 8 }}>
            {[{ label: '◎ CÉL', value: '2 500 pont', color: '#FF8AD9' }, { label: '⇄ LÉPÉS', value: `${movesLeft}/2 · ${round}. kör`, color: '#7DD3FC' }, { label: '🎁 JUTALOM', value: '6 VORQYNE COIN', color: '#FF8AD9' }].map(card => (
              <View key={card.label} style={{ flex: 1, backgroundColor: 'rgba(16,8,42,0.92)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 7 }}>
                <Text style={{ color: card.color, fontSize: 11, fontWeight: '900' }}>{card.label}</Text>
                <Text numberOfLines={1} style={{ color: 'white', fontSize: 13, fontWeight: '900', marginTop: 1 }}>{card.value}</Text>
              </View>
            ))}
          </View>
          <View style={{ width: '100%', height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.13)', marginTop: 7 }}>
            <LinearGradient colors={['#FF2EAA', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${progress * 100}%`, height: 6, borderRadius: 3 }} />
          </View>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <TouchableOpacity onPress={() => setShopOpen(true)} activeOpacity={0.88} accessibilityLabel="BOOSTER BOLT megnyitása"
              style={{ flex: 1.25, borderRadius: 18, overflow: 'hidden', shadowColor: '#FF2EAA', shadowOpacity: 0.7, shadowRadius: 16, elevation: 8 }}>
              <LinearGradient colors={['#F59E0B', '#FF2EAA', '#7C3AED']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 11 }}>
                <Text style={{ color: 'white', fontWeight: '900', fontSize: 15 }}>🛒 BOOSTER BOLT</Text>
                <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 22, height: 22 }} />
                <Text style={{ color: 'white', fontWeight: '900' }}>{shopCoins}</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={useStorm} disabled={stars < 6} accessibilityLabel="Neon Vihar booster"
              style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: stars >= 6 ? '#7C3AED' : 'rgba(30,20,60,0.85)', alignItems: 'center', justifyContent: 'center', opacity: stars >= 6 ? 1 : 0.55 }}>
              <Text style={{ fontSize: 20 }}>⚡</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={start} activeOpacity={0.88} accessibilityLabel="GEMSTORM párbaj indítása"
              style={{ flex: 1, borderRadius: 18, overflow: 'hidden', shadowColor: '#22D3EE', shadowOpacity: 0.7, shadowRadius: 16, elevation: 8 }}>
              <LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ alignItems: 'center', paddingVertical: 12 }}>
                <Text numberOfLines={1} style={{ color: 'white', fontWeight: '900', fontSize: 14 }}>{playing ? '⚔ Új párbaj' : '⚔ Párbaj indítása'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
        {shopOpen && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(3,0,16,0.88)', justifyContent: 'flex-end', zIndex: 40 }}>
            <View style={{ maxHeight: '82%', backgroundColor: '#0D0624', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, paddingBottom: 112 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: 'white', fontSize: 21, fontWeight: '900' }}>🛒 BOOSTER BOLT</Text>
                <TouchableOpacity onPress={() => setShopOpen(false)} accessibilityLabel="Bolt bezárása" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={20} color="white" />
                </TouchableOpacity>
              </View>
              <Text style={{ color: '#CDBFE8', fontSize: 12, marginTop: 4 }}>A győztes 6 VORQYNE COIN-t nyer, abból vásárol boostert. Egyenleg: {shopCoins} VORQYNE COIN</Text>
              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                {BOOSTER_SHOP.map(item => (
                  <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(35,14,75,0.92)', borderRadius: 18, padding: 12, marginBottom: 9 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,46,170,0.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 23 }}>{item.icon}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: 'white', fontWeight: '900' }}>{item.name}</Text>
                      <Text style={{ color: '#CDBFE8', fontSize: 11 }}>{item.ability}</Text>
                      <Text style={{ color: '#FF8AD9', fontSize: 11, fontWeight: '800' }}>Készlet: {inventory[item.id] || 0} · Ár: {item.price} VORQYNE COIN</Text>
                    </View>
                    <View style={{ gap: 6 }}>
                      <TouchableOpacity onPress={() => buyBooster(item.id, item.price)} style={{ backgroundColor: '#FF2EAA', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>Vásárlás</Text></TouchableOpacity>
                      {!!inventory[item.id] && playing && <TouchableOpacity onPress={() => useInventoryBooster(item.id)} style={{ backgroundColor: '#2563EB', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>Használat</Text></TouchableOpacity>}
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        )}
      </LinearGradient>
      <PrimaryNav />
    </View>
  );
}
