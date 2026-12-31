import {useTr} from '@/lib/i18n/translations';
import {C} from '@/lib/theme';
import {useAppTheme} from '@/lib/appTheme';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Image, Platform, StatusBar, useWindowDimensions, Animated, Easing, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { createVideoPlayer } from 'expo-video';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BrandMark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { gemstormCardArtwork } from '@/components/GameCardArtwork';
import { vorqyneCoinArtwork } from '@/components/VorqyneCoinArtwork';
import { gemstormGemArtwork } from '@/components/GemstormGemArtwork';
import { gemstormSounds } from '@/components/GemstormSounds';
import { gemstormScreenArtwork } from '@/components/GemstormScreenArtwork';
import { Image as ExpoImage } from 'expo-image';
import { gemstormWinnerArtwork } from '@/components/GemstormWinnerArtwork';
import { supabase } from './supabase';
import { MATCH_SIZE, createBoard, findMatches, baseGem, type Board } from './lib/match3Engine';
import { gemstormJoinQueue, gemstormCancelQueue, gemstormGetMatch, gemstormMove, gemstormBooster, gemstormUseBooster, gemstormBuyBooster, gemstormForfeit, gemstormClaimTimeout, vorqyneCoinBalance, subscribeGemstormMatch, type GemstormMatch } from './lib/gemstormOnline';

// GEMSTORM: pontosan 2 valódi játékos párbajonként, ellenfél nélkül a
// játék nem indul el. Aki csatlakozik, random kap egy várakozó játékost;
// ha nincs várakozó, sorba áll és vár. Sok 2 fős párbaj fut párhuzamosan.
// Nincs tét: 5 forduló, aki több pontot szerez, az nyer, a győztes
// 10 VORQYNE COIN-t kap. A profilkép helye fenntartva: belépéskor a
// játékos saját profilképe kerül be a saját keretével, előrajzolt karika nincs,
// előre nincs keret beállítva sehova.
// A tábla, pontszám, körök és elszámolás szerveroldali (lib/gemstormOnline.ts).
const MATCH_ROUNDS = 5;
const MATCH_MOVES_PER_TURN = 2;
const MATCH_TURN_SECONDS = 30;
const MATCH_WINNER_REWARD = 10;
const BOOSTER_SHOP = [
  { id: 'hammer', icon: '🔨', name: 'Kalapács', price: 5, ability: 'Egy kiválasztott követ összetör, lépés nélkül.' },
  { id: 'shuffle', icon: '🔀', name: 'Keverés', price: 5, ability: 'Újrakeveri a táblát, lépés nélkül.' },
  { id: 'extra_time', icon: '⏰', name: '+15 másodperc', price: 6, ability: '15 másodperccel több köridő.' },
  { id: 'extra_move', icon: '✨', name: 'Extra lépés', price: 8, ability: '+1 lépés az aktuális körben.' },
  { id: 'storm', icon: '⚡', name: 'Neon Vihar töltés', price: 10, ability: 'Azonnal feltölti a Neon Vihar boostert.' },
] as const;
type BoosterId = typeof BOOSTER_SHOP[number]['id'];
// Booster mozgásideje képkockánként (48 képkocka x 55 ms előnézet alapján).
// Amíg a booster mozgása tart, az időzítő a háttérben SZÜNETEL: nem fogy,
// nem ketyeg, nem jár le. A hatás a mozgás végén lép életbe, utána az óra
// onnan folytatódik, ahol megállt.
const BOOSTER_MOTION_MS: Record<string, number> = {
  hammer: 1500, shuffle: 2200, extra_time: 2200, extra_move: 2000,
  storm: 2200, row_blast: 2000, color_bomb: 2200, double_points: 2000,
  crystal_shield: 2200,
};
const gameCards = [
  { id: 'gemstorm', title: 'VORQYNE GEMSTORM', sub: '2 játékos · random párosítás · 5 forduló · közös tábla', artwork: gemstormCardArtwork },
] as const;
function playGemSound(name: string) {
  try { const player: any = createVideoPlayer({ uri: gemstormSounds[name] } as any); player.volume = 1; player.play(); setTimeout(() => { try { player.release?.(); } catch {} }, 6000); } catch {}
}
function GemCell({ value, selected, size, onPress }: { value: number; selected: boolean; size: number; onPress: () => void }) { const tr=useTr();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => { anim.setValue(0); Animated.spring(anim, { toValue: 1, friction: 6, tension: 110, useNativeDriver: true }).start(); }, [value]);
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={tr("Gyémánt")}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? 'rgba(202,151,33,0.28)' : 'rgba(10,6,38,0.55)', borderRadius: 8 }}>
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
  const colors = ['#F59E0B', '#F59E0B', '#22D3EE', '#A3C5E2', '#22C55E', '#F59E0B'];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -56, right: -56, top: -56, bottom: -56, zIndex: 0, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 36 }, (_, i) => { const angle = (i / 36) * Math.PI * 2; const dist = 46 + (i % 3) * 20;
        return <Animated.View key={i} style={{ position: 'absolute', width: 5, height: 5, borderRadius: 3, backgroundColor: colors[i % colors.length], shadowColor: colors[i % colors.length], shadowOpacity: 1, shadowRadius: 8, opacity: anim.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }), transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] }) }, { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist] }) }] }} />; })}
    </View>
  );
}
// Záró kép a párbaj végén, felkonferálás jelleggel: élethű tűzijáték és
// reflektorcsóvák CSAK a háttérben. A győztes profilképe a saját keretével,
// a neve, a pontszám és a gombok végig mozdulatlanul állnak — semmi nem
// csúszik, nem ugrik, nem skálázódik. A keret saját animációját semmi nem
// gátolja: nincs fölötte mozgó réteg, nincs vágás (overflow visible).
function WinnerCelebration({ winner, myScore, oppScore, me, opponent, recognized, onAgain, onClose }: {
  winner: 'me' | 'opp' | 'draw'; myScore: number; oppScore: number;
  me: { id?: string; uri?: string | null; frameId?: string | null; name?: string };
  opponent: { id?: string; uri?: string | null; frameId?: string | null; name?: string };
  recognized: boolean;
  onAgain: () => void; onClose: () => void;
}) { const tr=useTr();
  const announce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(announce, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(announce, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start(); return () => loop.stop();
  }, [announce]);
  const title = winner === 'draw' ? tr("DÖNTETLEN") : tr("PÁRBAJ VÉGE");
  const name = winner === 'me' ? (me.name || 'Te') : winner === 'opp' ? (opponent.name || 'Ellenfél') : `${me.name || 'Te'} · ${opponent.name || 'Ellenfél'}`;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(3,8,18,0.92)', alignItems: 'center', justifyContent: 'center', zIndex: 50, paddingHorizontal: 24, paddingBottom: 90 }}>
      {/* Animált kép réteg a LIVE ajándékok mintájára: csak a háttér mozog,
          a profilkép+keret, név, pontszám és gombok helye szabad/élő adat. */}
      <ExpoImage source={gemstormWinnerArtwork as any} contentFit="cover" autoplay pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ alignItems: 'center', zIndex: 1 }}>
        <Text style={{ fontSize: 44 }}>🏆</Text>
        {/* felkonferáló szalag: csak a fénye lüktet, nem mozog */}
        <Animated.View style={{ backgroundColor: 'rgba(46,38,19,0.92)', borderRadius: 99, paddingHorizontal: 18, paddingVertical: 5, marginTop: 4,
          opacity: announce.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }) }}>
          <Text style={{ color: '#F9F0DC', fontSize: 13, fontWeight: '900', letterSpacing: 3 }}>{tr("🎙 A PÁRBAJ VÉGE")}</Text>
        </Animated.View>
        <Text style={{ color: 'white', fontSize: 38, fontWeight: '900', fontStyle: 'italic', textShadowColor: '#F59E0B', textShadowRadius: 22, marginTop: 4 }}>{title}</Text>
        <View style={{ width: 264, height: 264, alignItems: 'center', justifyContent: 'center', marginTop: 2, overflow: 'visible' }}>
          {/* lágy fényudvar a győztes mögött, mozdulatlan */}
          <View pointerEvents="none" style={{ position: 'absolute', width: 238, height: 238, borderRadius: 119, backgroundColor: 'rgba(56,121,178,0.22)', shadowColor: '#F59E0B', shadowOpacity: 0.9, shadowRadius: 42 }} />
          {/* A győztes automatikusan felismert profilképe a saját keretével,
              előre feltöltött kép/keret és előrajzolt karika nélkül.
              A keret animációja szabadon fut (autoplay, vágás nélkül). */}
          <View style={{ zIndex: 2, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
            {winner === 'opp'
              ? <AvatarWithFrame size={118} uri={opponent.uri} userId={opponent.id} frameId={opponent.frameId} name={opponent.name} />
              : recognized
                ? <AvatarWithFrame size={118} uri={me.uri} userId={me.id} frameId={me.frameId} name={me.name} />
                : <View style={{ width: 118, height: 118 }} />}
          </View>
        </View>
        <Text numberOfLines={1} style={{ color: 'white', fontSize: 26, fontWeight: '900', marginTop: 2 }}>{name}</Text>
        <Text style={{ color: '#BFD5E8', fontSize: 14, fontWeight: '800', marginTop: 4 }}>{MATCH_ROUNDS} forduló után · {myScore} – {oppScore} pont</Text>
        {winner === 'me' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, backgroundColor: 'rgba(17,30,41,0.95)', borderRadius: 99, paddingHorizontal: 18, paddingVertical: 9 }}>
            <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 34, height: 34 }} />
            <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>+{MATCH_WINNER_REWARD} VORQYNE COIN</Text>
          </View>
        )}
        {winner === 'draw' && <Text style={{ color: '#EFD59A', fontWeight: '800', marginTop: 12 }}>{tr("Egyenlő pont · nincs coinmozgás")}</Text>}
        <TouchableOpacity onPress={onAgain} activeOpacity={0.88} accessibilityLabel={tr("Új párbaj indítása")} style={{ marginTop: 22, borderRadius: 18, overflow: 'hidden', shadowColor: '#22D3EE', shadowOpacity: 0.8, shadowRadius: 18, elevation: 10 }}>
          <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: 34, paddingVertical: 14 }}>
            <Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>{tr("⚔ Új párbaj")}</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity onPress={onClose} accessibilityLabel={tr("Záró kép bezárása")} style={{ marginTop: 12, paddingHorizontal: 20, paddingVertical: 8 }}>
          <Text style={{ color: '#BFD5E8', fontWeight: '800' }}>{tr("Bezárás")}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
const STARS = Array.from({ length: 70 }, (_, i) => ({ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, s: 1 + (i % 3), o: 0.25 + (i % 5) * 0.14 }));

export default function GamesScreen() { const tr=useTr();
 useAppTheme();
  const params = useLocalSearchParams<{ game?: string }>();
  const selectedGame = params.game === 'gemstorm' ? 'gemstorm' : null;
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [board, setBoard] = useState<Board>(() => createBoard());
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [turn, setTurn] = useState<'me' | 'opp'>('me');
  const [round, setRound] = useState(1);
  const [movesLeft, setMovesLeft] = useState(MATCH_MOVES_PER_TURN);
  const [seconds, setSeconds] = useState(MATCH_TURN_SECONDS);
  const [myScore, setMyScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [stars, setStars] = useState(0);
  const [status, setStatus] = useState('Csatlakozz a párbajhoz · a játék akkor indul, ha egy másik játékos is becsatlakozik');
  const [winner, setWinner] = useState<'me' | 'opp' | 'draw' | null>(null);
  const [endOpen, setEndOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [shopCoins, setShopCoins] = useState(0);
  const [inventory, setInventory] = useState<Record<string, number>>({});
  const [hammerArmed, setHammerArmed] = useState(false);
  const [boosterMotion, setBoosterMotion] = useState<BoosterId | 'storm' | null>(null);
  const boosterMotionRef = useRef(false);
  const [me, setMe] = useState<{ id?: string; uri?: string | null; frameId?: string | null; name?: string }>({});
  const [meRecognized, setMeRecognized] = useState(false);
  // Párosítási állapot: idle = még nem csatlakozott, waiting = sorban áll
  // ellenfélre várva (a tábla inaktív, a játék nem indult el),
  // playing = pontosan 2 valódi játékos párosítva, finished = vége.
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'playing' | 'finished'>('idle');
  const [match, setMatch] = useState<GemstormMatch | null>(null);
  const [opponent, setOpponent] = useState<{ id?: string; uri?: string | null; frameId?: string | null; name?: string }>({});
  const matchRef = useRef<GemstormMatch | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const meIdRef = useRef<string | undefined>(undefined);
  // Belépéskor a rendszer automatikusan felismeri a játékos profilképét és
  // megvásárolt/kiválasztott keretét a profiljából. Előre feltöltött
  // profilkép vagy keret nincs: felismerésig üres a fenntartott hely, és
  // kijelentkezve sem marad ott az előző fiók képe/kerete.
  const loadMe = useCallback(async () => { try {
    const { data } = await supabase.auth.getUser();
    if (!data.user) { setMe({}); meIdRef.current = undefined; setMeRecognized(true); return; }
    const { data: profile } = await supabase.from('profiles').select('avatar_url,frame_id,username').eq('id', data.user.id).maybeSingle();
    const localFrame = await AsyncStorage.getItem('@vorqyne/frame-selected');
    meIdRef.current = data.user.id;
    setMe({ id: data.user.id, uri: (profile as any)?.avatar_url || null,
      frameId: (profile as any)?.frame_id || localFrame || null,
      name: (profile as any)?.username || 'Te' });
    setMeRecognized(true);
  } catch { setMeRecognized(true); } }, []);
  useEffect(() => { loadMe(); }, [loadMe]);
  useFocusEffect(useCallback(() => { loadMe(); }, [loadMe]));
  const loadWallet = useCallback(async () => { try {
    const balance = await vorqyneCoinBalance();
    setShopCoins(balance.balance);
    const { data } = await supabase.from('gemstorm_booster_inventory')
      .select('booster_id,quantity');
    if (data) setInventory(Object.fromEntries(data.map((r: any) => [r.booster_id, r.quantity])));
  } catch {} }, []);
  useEffect(() => { loadWallet(); }, [loadWallet]);
  // Szerverállapot átvétele: közös tábla, pontszám, kör, lépés, idő.
  const applyMatch = useCallback((m: GemstormMatch) => {
    const myId = meIdRef.current;
    if (!myId) return;
    const iAmP1 = m.player1 === myId;
    matchRef.current = m; setMatch(m);
    setBoard(m.board); setSelected(null);
    setMyScore(iAmP1 ? m.score1 : m.score2);
    setOppScore(iAmP1 ? m.score2 : m.score1);
    setStars(iAmP1 ? m.charge1 : m.charge2);
    setRound(m.round); setMovesLeft(m.moves_left);
    setTurn(m.current_turn === myId ? 'me' : 'opp');
    setSeconds(Math.max(0, Math.ceil((new Date(m.turn_deadline).getTime() - Date.now()) / 1000)));
    setOpponent(iAmP1
      ? { id: m.player2, name: m.player2_name || 'Ellenfél', uri: m.player2_avatar_url, frameId: m.player2_frame_id }
      : { id: m.player1, name: m.player1_name || 'Ellenfél', uri: m.player1_avatar_url, frameId: m.player1_frame_id });
    if (m.status === 'finished') {
      const result = !m.winner ? 'draw' : m.winner === myId ? 'me' : 'opp';
      setPhase('finished'); setPlaying(false); setWinner(result); setEndOpen(true);
      if (result === 'me') { playGemSound('youWin'); playGemSound('fireworks'); setStatus(`🏆 Te nyertél! +${MATCH_WINNER_REWARD} VORQYNE COIN`); }
      else if (result === 'draw') setStatus('Döntetlen · nincs coinmozgás');
      else { playGemSound('fireworks'); setStatus('Az ellenfél nyert'); }
      loadWallet();
    } else {
      setPhase('playing'); setPlaying(true); setWinner(null);
      setStatus(m.current_turn === myId
        ? `${m.round}. forduló · te lépsz · közös tábla`
        : `${m.round}. forduló · az ellenfél lép…`);
    }
  }, [loadWallet]);
  // Csatlakozás: random párosítás a várakozók közül. Ha nincs ellenfél,
  // sorba állunk és várunk - a játék egyedül nem indul el.
  const joinDuel = useCallback(async () => {
    if (phaseRef.current === 'waiting' || phaseRef.current === 'playing') return;
    setEndOpen(false); setWinner(null); setBusy(true);
    try {
      if (!meIdRef.current) await loadMe();
      if (!meIdRef.current) { setStatus('A párbajhoz be kell jelentkezned'); return; }
      const result = await gemstormJoinQueue(0, MATCH_SIZE);
      if (result.status === 'matched') { applyMatch(result.match); playGemSound('select'); }
      else {
        setPhase('waiting'); setPlaying(false); setOpponent({});
        setMyScore(0); setOppScore(0); setRound(1);
        setStatus('Ellenfél keresése… a párbaj akkor indul, ha egy másik játékos becsatlakozik');
      }
    } catch {
      setPhase('idle');
      setStatus('A párosítás most nem érhető el · próbáld újra később');
    } finally { setBusy(false); }
  }, [applyMatch, loadMe]);
  const cancelWaiting = useCallback(async () => {
    setPhase('idle'); setPlaying(false);
    setStatus('Várakozás megszakítva · csatlakozz újra, ha játszani szeretnél');
    try { await gemstormCancelQueue(); } catch {}
  }, []);
  // Várakozás közben szívverés: újra hívjuk a csatlakozást, így a szerver
  // random párosít egy másik várakozóval, amint van szabad ellenfél.
  useEffect(() => {
    if (phase !== 'waiting') return;
    const timer = setInterval(async () => {
      try {
        const result = await gemstormJoinQueue(0, MATCH_SIZE);
        if (result.status === 'matched' && phaseRef.current === 'waiting') {
          applyMatch(result.match); playGemSound('select');
        }
      } catch {}
    }, 2000);
    return () => clearInterval(timer);
  }, [phase, applyMatch]);
  // Játék közben: valós idejű frissítés + tartalék lekérdezés újracsatlakozáshoz.
  useEffect(() => {
    if (phase !== 'playing' || !match?.id) return;
    const unsubscribe = subscribeGemstormMatch(match.id, applyMatch);
    const timer = setInterval(async () => {
      try { applyMatch(await gemstormGetMatch(match.id)); } catch {}
    }, 3000);
    return () => { unsubscribe(); clearInterval(timer); };
  }, [phase, match?.id, applyMatch]);
  // Köridő visszaszámlálás a szerver határideje alapján.
  useEffect(() => {
    if (!playing || winner) return;
    const timer = setInterval(() => {
      if (boosterMotionRef.current) return;
      const m = matchRef.current;
      if (!m) return;
      const left = Math.max(0, Math.ceil((new Date(m.turn_deadline).getTime() - Date.now()) / 1000));
      setSeconds(left);
      if (left <= 10 && left > 0) playGemSound('tick');
      if (left === 10) playGemSound('hurryUp');
      if (left <= 0) {
        gemstormClaimTimeout(m.id).then(applyMatch).catch(() => {});
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [playing, winner, applyMatch]);
  // Booster aktiválás: előbb a képkockánkénti mozgás fut le az időzítő
  // szüneteltetésével, a hatás csak a mozgás végén lép életbe.
  const runBoosterMotion = useCallback((id: BoosterId | 'storm', label: string, apply: () => void | Promise<void>) => {
    if (boosterMotionRef.current) return;
    boosterMotionRef.current = true; setBoosterMotion(id); setBusy(true);
    setStatus(`${label} · időzítő szünetel, amíg a booster mozog`);
    setTimeout(async () => {
      try { await apply(); } finally {
        boosterMotionRef.current = false; setBoosterMotion(null); setBusy(false);
      }
    }, BOOSTER_MOTION_MS[id] || 2000);
  }, []);
  const start = joinDuel;
  const forfeit = useCallback(async () => {
    const m = matchRef.current;
    if (!m) return;
    try { applyMatch(await gemstormForfeit(m.id)); } catch {}
  }, [applyMatch]);
  const tapGem = async (index: number) => {
    const m = matchRef.current;
    if (!m || phase !== 'playing' || busy || boosterMotion || turn !== 'me' || winner) return;
    if (hammerArmed) {
      setHammerArmed(false); playGemSound('hammer');
      runBoosterMotion('hammer', tr("Kalapács üt"), async () => {
        try {
          applyMatch(await gemstormUseBooster(m, 'hammer', index));
          setInventory(v => ({ ...v, hammer: Math.max(0, (v.hammer || 0) - 1) }));
          setStatus('Kalapács · egy kő összetörve');
        } catch { setStatus('A booster használata nem sikerült'); }
      });
      return;
    }
    if (selected === null) { setSelected(index); playGemSound('select'); return; }
    if (selected === index) { setSelected(null); return; }
    const a = selected; setSelected(null);
    const swapped = [...board]; [swapped[a], swapped[index]] = [swapped[index], swapped[a]];
    const adjacent = Math.abs(Math.floor(a / MATCH_SIZE) - Math.floor(index / MATCH_SIZE))
      + Math.abs((a % MATCH_SIZE) - (index % MATCH_SIZE)) === 1;
    if (!adjacent || !findMatches(swapped).size) {
      playGemSound('invalid'); setStatus('Csak szomszédos köveket cserélhetsz, találattal'); return;
    }
    playGemSound('swap'); setBusy(true);
    try {
      const next = await gemstormMove(m, a, index);
      const gained = (meIdRef.current === next.player1 ? next.score1 : next.score2) - myScore;
      if (gained >= 600) { setCombo(3); playGemSound('amazing'); }
      else if (gained >= 350) { setCombo(2); playGemSound('superCombo'); }
      else { setCombo(1); playGemSound('match'); }
      applyMatch(next);
    } catch { setStatus('A lépést a szerver nem fogadta el · frissítettem az állást');
      try { applyMatch(await gemstormGetMatch(m.id)); } catch {} }
    finally { setBusy(false); }
  };
  const useStorm = () => {
    const m = matchRef.current;
    if (!m || phase !== 'playing' || turn !== 'me' || busy || boosterMotion || stars < 6) return;
    playGemSound('booster');
    runBoosterMotion('storm', 'Neon Vihar csap', async () => {
      try {
        applyMatch(await gemstormBooster(m));
        setStatus('Neon Vihar · legnagyobb összefüggő csoport begyűjtve');
      } catch { setStatus('A Neon Vihar használata nem sikerült'); }
    });
  };
  const buyBooster = async (id: BoosterId, price: number) => {
    if (shopCoins < price) { setStatus('Nincs elég VORQYNE COIN · nyerj párbajt boosterre'); return; }
    try {
      const result = await gemstormBuyBooster(id);
      setShopCoins(result.balance);
      setInventory(v => ({ ...v, [id]: result.quantity }));
      playGemSound('select');
    } catch { setStatus('A vásárlás most nem érhető el'); }
  };
  const useInventoryBooster = (id: BoosterId) => {
    const m = matchRef.current;
    if (!m || !inventory[id] || phase !== 'playing' || turn !== 'me' || boosterMotion) return;
    setShopOpen(false);
    if (id === 'hammer') { setHammerArmed(true); setStatus('Kalapács · koppints egy kőre'); return; }
    const labels: Record<string, string> = {
      shuffle: 'Keverés', extra_time: '+15 másodperc',
      extra_move: 'Extra lépés', storm: 'Neon Vihar töltés',
    };
    playGemSound(id === 'shuffle' ? 'shuffle' : 'booster');
    runBoosterMotion(id, labels[id], async () => {
      try {
        applyMatch(await gemstormUseBooster(m, id));
        setInventory(v => ({ ...v, [id]: Math.max(0, (v[id] || 0) - 1) }));
      } catch { setStatus('A booster használata nem sikerült'); }
    });
  };
  // Magasság-költségvetés S23-ra (360x780 dp), levágás nélkül: a tartalom
  // a PrimaryNav fölött ér véget (Android: bottom 30 + height 64, +8 dp rés;
  // iOS: bottom 10 + height 64, +8 dp rés). A táblán kívüli rögzített rész
  // kb. 352 dp (fejléc 50 + VS-sor 163 + státusz 18 + táblakeret 6 +
  // kártyák 47 + progress 12 + gombok 51 + térközök), erre jön 6 dp
  // biztonsági tartalék. S23-on így a tábla 288 dp (36 dp cella), a
  // BOOSTER BOLT sor teljesen a navigáció fölött marad. Nyitott segítségnél
  // a tábla zsugorodik, nem a gombok csúsznak a navigáció alá.
  const topPad = Platform.OS === 'ios' ? 46 : 26;
  const bottomPad = Platform.OS === 'ios' ? 82 : 102;
  const helpReserve = helpOpen ? 66 : 0;
  const boardSide = Math.max(160, Math.min(windowWidth - 28, windowHeight - topPad - bottomPad - 358 - helpReserve, 288));
  const cell = Math.floor(boardSide / MATCH_SIZE);
  const boardW = cell * MATCH_SIZE;
  const timeText = `00:${String(seconds).padStart(2, '0')}`;
  // Nincs pontcél: a progress fordulóalapú (5 forduló), a pontsávok a
  // vezető játékos pontjához mérnek, nem kitalált célhoz.
  const progress = phase === 'finished' ? 1 : phase === 'playing' ? (round - 1) / MATCH_ROUNDS : 0;
  const leaderScore = Math.max(myScore, oppScore, 1);

  if (selectedGame !== 'gemstorm') {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <LinearGradient colors={[C.panel2, C.bg, C.bg2]} style={{ flex: 1, paddingHorizontal: 18, paddingTop: Platform.OS === 'ios' ? 58 : 42, paddingBottom: 140 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <BrandMark size={44} />
            <View>
              <Text style={{ color: C.white, fontSize: 26, fontWeight: '900' }}>VORQYNE <Text style={{ color: '#F59E0B' }}>{tr("Játékok")}</Text></Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{tr("Egyetlen játék, prémium szinten.")}</Text>
            </View>
          </View>
          {gameCards.map(game => (
            <TouchableOpacity key={game.id} onPress={() => router.push(`/games?game=${game.id}` as any)} activeOpacity={0.88}
              style={{ marginTop: 22, borderRadius: 26, overflow: 'hidden', backgroundColor: C.panel, shadowColor: '#F59E0B', shadowOpacity: 0.55, shadowRadius: 22, elevation: 10 }}>
              <Image source={game.artwork as any} resizeMode="cover" style={{ width: '100%', height: 330 }} />
              <View style={{ padding: 16 }}>
                <Text style={{ color: C.white, fontSize: 22, fontWeight: '900' }}>{game.title}</Text>
                <Text style={{ color: C.muted, marginTop: 4 }}>{game.sub}</Text>
                <Text style={{ color: '#EFD59A', fontWeight: '900', marginTop: 10 }}>{tr("▶ Párbaj megnyitása")}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </LinearGradient>
        <PrimaryNav />
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1 }}>
        <Image source={gemstormScreenArtwork as any} resizeMode="cover" accessibilityLabel={tr("VORQYNE GEMSTORM kozmikus háttér")} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: windowWidth, height: windowHeight }} />
        <View style={{ flex: 1, paddingHorizontal: 10, paddingTop: topPad, paddingBottom: bottomPad, alignItems: 'center' }}>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <TouchableOpacity onPress={() => router.replace('/games' as any)} accessibilityLabel={tr("Vissza a játékokhoz")} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(16,28,39,0.85)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="menu" size={19} color="white" />
            </TouchableOpacity>
            <View style={{ alignItems: 'center', marginTop: -2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <BrandMark size={34} />
                <Text style={{ color: 'white', fontSize: 23, fontWeight: '900', letterSpacing: 1, textShadowColor: '#C9A24B', textShadowRadius: 16 }}>VORQYNE</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: -5, marginLeft: 42 }}>
                <Text style={{ color: '#F59E0B', fontSize: 17, fontWeight: '900', fontStyle: 'italic', textShadowColor: '#F59E0B', textShadowRadius: 16 }}>GEMSTORM 💎</Text>
                <View style={{ paddingHorizontal: 10, paddingVertical: 2, borderRadius: 99, backgroundColor: 'rgba(20,36,50,0.9)' }}>
                  <Text style={{ color: 'white', fontSize: 10, fontWeight: '900', letterSpacing: 2 }}>{tr("⚔ PÁRBAJ")}</Text>
                </View>
              </View>
            </View>
            <TouchableOpacity onPress={() => setHelpOpen(v => !v)} accessibilityLabel={tr("Segítség")} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(16,28,39,0.85)', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: 'white', fontWeight: '900' }}>?</Text>
            </TouchableOpacity>
          </View>
          {helpOpen && <Text style={{ color: '#E4EEF6', fontSize: 12, textAlign: 'center', marginTop: 6 }}>Pontosan 2 valódi játékos párbajozik, random párosítással a várakozók közül; egyedül a játék nem indul el. Cserélj szomszédos köveket 3+ találatért. 5 forduló, fordulónként 2 lépés: aki több pontot szerez, az nyer. Nincs tét, a győztes 10 VORQYNE COIN-t kap boosterre.</Text>}
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-start', marginTop: 6 }}>
            <View style={{ flex: 1, alignItems: 'center' }} accessibilityLabel={tr("Saját profilkép helye")}>
              {/* Fenntartott hely a profilképnek és a saját keretének, előrajzolt karika nélkül */}
              <View style={{ width: '100%', height: 84, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
                <Fireworks active={winner === 'me'} />
                {meRecognized
                  ? <AvatarWithFrame size={50} uri={me.uri} userId={me.id} frameId={me.frameId} name={me.name} />
                  : <View style={{ width: 50, height: 50 }} />}
              </View>
              <View style={{ width: '100%', backgroundColor: 'rgba(17,30,41,0.92)', borderRadius: 12, paddingHorizontal: 4, paddingVertical: 2, marginTop: -2 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: 'white', fontWeight: '900', fontSize: 12, textAlign: 'center' }}>{meRecognized && me.name ? me.name : 'Te'}</Text>
                <Text style={{ color: '#BFD5E8', fontSize: 10, textAlign: 'center' }}>LVL 1</Text>
              </View>
              <Text style={{ color: '#EFD59A', fontWeight: '900', fontSize: 16, marginTop: 2 }}>◆ {myScore}</Text>
              <View style={{ width: '88%', height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 2 }}>
                <View style={{ width: `${myScore / leaderScore * 100}%`, height: 5, borderRadius: 3, backgroundColor: '#F59E0B' }} />
              </View>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ width: '100%', textAlign: 'center', color: '#F59E0B', fontSize: 10.5, fontWeight: '800', marginTop: 2 }}>🔥 SOROZAT x{Math.max(1, combo)} ⚡{stars}/6</Text>
            </View>
            <View style={{ alignItems: 'center', width: 140, paddingTop: 8 }}>
              <LinearGradient colors={seconds <= 10 && playing ? ['#EF4444', '#B91C1C'] : ['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={{ width: 64, height: 64, borderRadius: 32, padding: 4, shadowColor: '#F59E0B', shadowOpacity: 0.8, shadowRadius: 18, elevation: 10 }}>
                <View style={{ flex: 1, borderRadius: 32, backgroundColor: C.panel, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: C.white, fontSize: 20, fontWeight: '900' }}>{timeText}</Text>
                  {boosterMotion
                    ? <Text style={{ color: '#FFD166', fontSize: 8.5, fontWeight: '800' }}>{tr("⏸ SZÜNETEL")}</Text>
                    : <><Text style={{ color: '#BFD5E8', fontSize: 8.5, fontWeight: '800' }}>{tr("HÁTRA VAN")}</Text>
                      <Text style={{ color: '#BFD5E8', fontSize: 8.5, fontWeight: '800' }}>{round}/{MATCH_ROUNDS} forduló</Text></>}
                </View>
              </LinearGradient>
              <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(17,30,41,0.94)', borderRadius: 16, paddingHorizontal: 8, paddingVertical: 5, marginTop: 5 }}>
                <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 22, height: 22 }} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: '#EFD59A', fontSize: 9, fontWeight: '900' }}>JUTALOM</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: 'white', fontSize: 11.5, fontWeight: '900' }}>10 VORQYNE COIN</Text>
                </View>
              </View>
              <Text style={{ color: 'white', fontSize: 20, fontWeight: '900', fontStyle: 'italic', textShadowColor: '#F59E0B', textShadowRadius: 12, marginTop: 1 }}>VS</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'center' }} accessibilityLabel={tr("Ellenfél profilkép helye")}>
              {/* Fenntartott hely az ellenfél profilképének és keretének, előrajzolt karika nélkül */}
              <View style={{ width: '100%', height: 84, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
                <Fireworks active={winner === 'opp'} />
                {opponent.id
                  ? <AvatarWithFrame size={50} uri={opponent.uri} userId={opponent.id} frameId={opponent.frameId} name={opponent.name} />
                  : <View style={{ width: 50, height: 50 }} />}
              </View>
              <View style={{ width: '100%', backgroundColor: 'rgba(8,25,55,0.92)', borderRadius: 12, paddingHorizontal: 4, paddingVertical: 2, marginTop: -2 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ color: 'white', fontWeight: '900', fontSize: 12, textAlign: 'center' }}>{opponent.id ? (opponent.name || 'Ellenfél') : tr("Ellenfélre vár…")}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: '#BFE3FF', fontSize: 10, textAlign: 'center' }}>{opponent.id ? tr("2 játékos") : tr("random párosítás")}</Text>
              </View>
              <Text style={{ color: '#7DD3FC', fontWeight: '900', fontSize: 16, marginTop: 2 }}>◆ {oppScore}</Text>
              <View style={{ width: '88%', height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 2 }}>
                <View style={{ width: `${oppScore / leaderScore * 100}%`, height: 5, borderRadius: 3, backgroundColor: '#22D3EE' }} />
              </View>
              <Text numberOfLines={1} style={{ width: '100%', textAlign: 'center', color: '#7DD3FC', fontSize: 10.5, fontWeight: '800', marginTop: 2 }}>🛡 SZINT</Text>
            </View>
          </View>
          {!!status && <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#E4EEF6', fontSize: 11, fontWeight: '700', marginTop: 3 }}>{status}</Text>}
          <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ marginTop: 5, padding: 3, borderRadius: 20, shadowColor: '#000000', shadowOpacity: 0.9, shadowRadius: 24, elevation: 12 }}>
            <View style={{ width: boardW, height: boardW, borderRadius: 17, backgroundColor: 'rgba(4,10,24,0.92)', flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden' }}>
              {board.map((value, index) => <GemCell key={index} value={value} size={cell} selected={selected === index} onPress={() => tapGem(index)} />)}
              {phase !== 'playing' && (
                <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(4,10,24,0.72)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, zIndex: 5 }}>
                  <Text style={{ fontSize: 34 }}>⚔</Text>
                  <Text style={{ color: 'white', fontSize: 19, fontWeight: '900', textAlign: 'center', marginTop: 6 }}>
                    {phase === 'waiting' ? tr("Ellenfél keresése…") : tr("2 játékos párbaja")}
                  </Text>
                  <Text style={{ color: '#E4EEF6', fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 6 }}>
                    {phase === 'waiting'
                      ? tr("A párbaj akkor indul, ha egy másik játékos becsatlakozik. Random párosítás a várakozók közül.")
                      : tr("Csatlakozz, és random kapsz egy várakozó játékost. Egyedül a játék nem indul el.")}
                  </Text>
                  {phase === 'waiting' && (
                    <TouchableOpacity onPress={cancelWaiting} accessibilityLabel={tr("Várakozás megszakítása")}
                      style={{ marginTop: 14, borderRadius: 16, backgroundColor: 'rgba(202,151,33,0.22)', paddingHorizontal: 20, paddingVertical: 10 }}>
                      <Text style={{ color: '#F9F0DC', fontWeight: '900' }}>{tr("Várakozás megszakítása")}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              {combo >= 2 && playing && (
                <View pointerEvents="none" style={{ position: 'absolute', right: 8, top: '34%', backgroundColor: 'rgba(46,38,19,0.94)', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, shadowColor: '#F59E0B', shadowOpacity: 1, shadowRadius: 16, elevation: 10 }}>
                  <Text style={{ color: 'white', fontWeight: '900', fontStyle: 'italic' }}>Szuper kombó! x{combo} ⚡</Text>
                </View>
              )}
            </View>
          </LinearGradient>
          <View style={{ width: '100%', flexDirection: 'row', gap: 8, marginTop: 7 }}>
            {[{ label: '◎ SZABÁLY', value: 'Több pont nyer', color: '#EFD59A' }, { label: '⇄ LÉPÉS', value: `${movesLeft}/2 · ${round}. forduló`, color: '#7DD3FC' }, { label: '🎁 JUTALOM', value: '10 VORQYNE COIN', color: '#EFD59A' }].map(card => (
              <View key={card.label} style={{ flex: 1, backgroundColor: 'rgba(10,20,42,0.92)', borderRadius: 14, paddingHorizontal: 8, paddingVertical: 6 }}>
                <Text style={{ color: card.color, fontSize: 11, fontWeight: '900' }}>{card.label}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: 'white', fontSize: 13, fontWeight: '900', marginTop: 1 }}>{card.value}</Text>
              </View>
            ))}
          </View>
          <View style={{ width: '100%', height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.13)', marginTop: 6 }}>
            <LinearGradient colors={['#F59E0B', '#22D3EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${progress * 100}%`, height: 6, borderRadius: 3 }} />
          </View>
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 7 }}>
            <TouchableOpacity onPress={() => setShopOpen(true)} activeOpacity={0.88} accessibilityLabel={tr("BOOSTER BOLT megnyitása")}
              style={{ flex: 1.25, height: 44, borderRadius: 18, overflow: 'hidden', shadowColor: '#F59E0B', shadowOpacity: 0.7, shadowRadius: 16, elevation: 8 }}>
              <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>🛒 BOOSTER BOLT</Text>
                <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 18, height: 18 }} />
                <Text style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>{shopCoins}</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={useStorm} disabled={stars < 6} accessibilityLabel="Neon Vihar booster"
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: stars >= 6 ? '#23272F' : 'rgba(23,41,57,0.85)', alignItems: 'center', justifyContent: 'center', opacity: stars >= 6 ? 1 : 0.55 }}>
              <Text style={{ fontSize: 20 }}>⚡</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={phase === 'playing' ? forfeit : phase === 'waiting' ? cancelWaiting : start} activeOpacity={0.88} accessibilityLabel={tr("GEMSTORM párbaj csatlakozás")}
              style={{ flex: 1, height: 44, borderRadius: 18, overflow: 'hidden', shadowColor: '#22D3EE', shadowOpacity: 0.7, shadowRadius: 16, elevation: 8 }}>
              <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: 'white', fontWeight: '900', fontSize: 13 }}>{phase === 'playing' ? tr("🏳 Feladás") : phase === 'waiting' ? tr("⏳ Várakozás…") : tr("⚔ Csatlakozás")}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
        {endOpen && winner && <WinnerCelebration winner={winner} myScore={myScore} oppScore={oppScore} me={me} opponent={opponent} recognized={meRecognized} onAgain={start} onClose={() => setEndOpen(false)} />}
        {shopOpen && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(3,8,18,0.88)', justifyContent: 'flex-end', zIndex: 40 }}>
            <View style={{ maxHeight: '82%', backgroundColor: C.panel, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, paddingBottom: 112 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: C.white, fontSize: 21, fontWeight: '900' }}>🛒 BOOSTER BOLT</Text>
                <TouchableOpacity onPress={() => setShopOpen(false)} accessibilityLabel={tr("Bolt bezárása")} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={20} color="white" />
                </TouchableOpacity>
              </View>
              <Text style={{ color: '#BFD5E8', fontSize: 12, marginTop: 4 }}>A győztes 10 VORQYNE COIN-t kap, abból vásárol boostert. Egyenleg: {shopCoins} VORQYNE COIN</Text>
              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                {BOOSTER_SHOP.map(item => (
                  <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(26,46,63,0.92)', borderRadius: 18, padding: 12, marginBottom: 9 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(202,151,33,0.22)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 23 }}>{item.icon}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: C.white, fontWeight: '900' }}>{item.name}</Text>
                      <Text style={{ color: '#BFD5E8', fontSize: 11 }}>{item.ability}</Text>
                      <Text style={{ color: '#EFD59A', fontSize: 11, fontWeight: '800' }}>Készlet: {inventory[item.id] || 0} · Ár: {item.price} VORQYNE COIN</Text>
                    </View>
                    <View style={{ gap: 6 }}>
                      <TouchableOpacity onPress={() => buyBooster(item.id, item.price)} style={{ backgroundColor: '#F59E0B', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>{tr("Vásárlás")}</Text></TouchableOpacity>
                      {!!inventory[item.id] && phase === 'playing' && <TouchableOpacity onPress={() => useInventoryBooster(item.id)} style={{ backgroundColor: '#B98A3E', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 12 }}>{tr("Használat")}</Text></TouchableOpacity>}
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        )}
      </View>
      <PrimaryNav />
    </View>
  );
}
