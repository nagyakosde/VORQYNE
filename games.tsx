import React, { useEffect, useRef, useState } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Image, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BrandMark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import { gamesBannerArtwork, vorqyneCoinArtwork } from '@/components/GamesArtwork';
import { supabase } from './supabase';

const stakes = [1, 3, 5, 10];
const questions = [
  { q: 'Melyik a VORQYNE szlogenje?', a: ['YOUR WORLD. YOUR STAGE.', 'WATCH ONLY.', 'SLEEP MORE.'], correct: 0 },
  { q: 'Mire használható a VORQYNE COIN?', a: ['Keretekre és játékokra', 'Készpénzre váltásra', 'Banki utalásra'], correct: 0 },
  { q: 'Mi a LIVE ajándékok rendszere?', a: ['Külön COIN rendszer', 'VORQYNE COIN extra', 'Ingyenes matrica'], correct: 0 },
  { q: 'Hány LIVE vendég lehet legfeljebb?', a: ['6', '2', '20'], correct: 0 },
  { q: 'Melyik szín tartozik a VORQYNE világához?', a: ['Neon rózsaszín', 'Bézs', 'Olívazöld'], correct: 0 },
];
const memoryColors = ['#FF2EAA', '#7C3AED', '#2563EB', '#22D3EE'];

export default function Games() {
  const [balance, setBalance] = useState<number | null>(null);
  const [unlimited, setUnlimited] = useState(false);
  const [stake, setStake] = useState(3);
  const [session, setSession] = useState(0);
  const [result, setResult] = useState('Válassz játékot és tétet. A VORQYNE COIN-nak nincs pénzbeli értéke.');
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

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !alive) return;
      const { data } = await supabase.from('coin_wallets').select('balance,unlimited').eq('user_id', auth.user.id).maybeSingle();
      if (!alive) return;
      setBalance(typeof data?.balance === 'number' ? data.balance : null);
      setUnlimited(!!data?.unlimited);
    })();
    return () => { alive = false; if (reactionTimer.current) clearTimeout(reactionTimer.current); };
  }, []);

  function settle(win: boolean, text: string) {
    setSession(value => value + (win ? stake : -stake));
    setResult(`${text} ${win ? `+${stake}` : `-${stake}`} VORQYNE COIN játékpont.`);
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
      if (reactionTimer.current) clearTimeout(reactionTimer.current);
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

  const card = { backgroundColor: '#120826', borderRadius: 20, padding: 16, marginBottom: 12, shadowColor: '#7C3AED', shadowOpacity: 0.35, shadowRadius: 16, elevation: 7 } as const;
  const button = { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 11, alignItems: 'center' as const };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#030008' }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingTop: (Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 28) : 0) + 14, paddingBottom: 132 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Vissza" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#160B28', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}><Ionicons name="chevron-back" size={23} color="white" /></TouchableOpacity>
            <BrandMark size={42} />
            <Text style={{ color: 'white', fontSize: 22, fontWeight: '900', marginLeft: 9 }}>VORQYNE</Text>
          </View>
          <Image source={vorqyneCoinArtwork as any} resizeMode="contain" style={{ width: 54, height: 54 }} />
        </View>
        <Text style={{ color: 'white', fontSize: 30, fontWeight: '900' }}>Játékok</Text>
        <Text style={{ color: '#B9B0C9', fontSize: 13, marginTop: 3, marginBottom: 10 }}>Párbajozz VORQYNE COIN tétben. Nincs pénzbeli értéke, készpénzre nem váltható.</Text>

        <Image source={gamesBannerArtwork as any} resizeMode="cover" accessibilityLabel="Játékok banner VORQYNE COIN-nal" style={{ width: '100%', height: 154, borderRadius: 18, marginBottom: 12 }} />

        <LinearGradient colors={['#24103F', '#160B38', '#0B2A6B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 16, marginBottom: 12 }}>
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>VORQYNE COIN egyenleg: {unlimited ? '∞' : balance ?? '—'}</Text>
          <Text style={{ color: '#D8CFE8', marginTop: 5, lineHeight: 18 }}>Játékmenet pont: {session > 0 ? '+' : ''}{session} VORQYNE COIN. A többjátékos online párbaj és a szerveroldali tétel­számolás előkészítve, jelenleg bot ellen játszhatsz, ezért a fiókegyenleg nem változik.</Text>
          <Text style={{ color: 'white', fontWeight: '800', marginTop: 12, marginBottom: 8 }}>Tét</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {stakes.map(value => (
              <TouchableOpacity key={value} onPress={() => setStake(value)} accessibilityRole="button" accessibilityState={{ selected: stake === value }} style={{ flex: 1 }}>
                <LinearGradient colors={stake === value ? ['#FF2EAA', '#7C3AED', '#2563EB'] : ['#2A1160', '#1B2A6B']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>{value}</Text></LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ color: '#FFD6F2', marginTop: 12, lineHeight: 19 }}>{result}</Text>
        </LinearGradient>

        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>⚡ Reakció párbaj</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>Bot ellen, ki koppint gyorsabban a jelre?</Text>
          <TouchableOpacity onPress={tapReaction} accessibilityRole="button" accessibilityLabel="Reakció párbaj">
            <LinearGradient colors={reactionState === 'ready' ? ['#22C55E', '#16A34A'] : ['#FF2EAA', '#7C3AED']} style={{ ...button, paddingVertical: 18 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 17 }}>{reactionState === 'ready' ? 'KOPPINTS MOST!' : reactionState === 'waiting' ? 'Várj…' : 'Indítás'}</Text></LinearGradient>
          </TouchableOpacity>
        </View>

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

        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>👆 Koppintás párbaj</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>5 másodperc, bot ellen. Koppintásaid: {tapCount}</Text>
          <TouchableOpacity onPress={() => tapRunning ? setTapCount(value => value + 1) : startTap()} accessibilityRole="button" accessibilityLabel="Koppintás párbaj">
            <LinearGradient colors={['#7C3AED', '#2563EB']} style={{ ...button, paddingVertical: 18 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 17 }}>{tapRunning ? `KOPPINTS! ${tapCount}` : 'Indítás'}</Text></LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>🎨 Memória színek</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>Jegyezd meg és ismételd az 5 szín sorrendjét.</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
            {memoryColors.map((color, index) => <TouchableOpacity key={color} onPress={() => tapMemory(index)} accessibilityRole="button" accessibilityLabel={`Memória szín ${index + 1}`} style={{ flex: 1, height: 64, borderRadius: 18, backgroundColor: color, opacity: highlight === index ? 1 : 0.45, transform: [{ scale: highlight === index ? 1.08 : 1 }] }} />)}
          </View>
          <TouchableOpacity onPress={startMemory}><LinearGradient colors={['#FF2EAA', '#7C3AED']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>Sorrend mutatása</Text></LinearGradient></TouchableOpacity>
        </View>

        <View style={card}>
          <Text style={{ color: 'white', fontSize: 19, fontWeight: '900' }}>🪙 Érme és kocka</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>Gyors párbaj bot ellen VORQYNE COIN tétben.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {['Fej', 'Írás'].map(choice => <TouchableOpacity key={choice} onPress={() => coinFlip(choice)} style={{ flex: 1 }}><LinearGradient colors={['#F59E0B', '#FF2EAA']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>{choice}</Text></LinearGradient></TouchableOpacity>)}
            <TouchableOpacity onPress={dice} style={{ flex: 1 }}><LinearGradient colors={['#2563EB', '#22D3EE']} style={button}><Text style={{ color: 'white', fontWeight: '900' }}>🎲 Kocka</Text></LinearGradient></TouchableOpacity>
          </View>
        </View>

        <View style={{ backgroundColor: '#160B28', borderRadius: 20, padding: 16 }}>
          <Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>👥 Online párbaj</Text>
          <Text style={{ color: '#B9B0C9', marginTop: 6, lineHeight: 19 }}>A felület többjátékos párbajra készült. Élő ellenfél és szerveroldali VORQYNE COIN elszámolás még nem aktív, addig bot ellen játszhatsz.</Text>
        </View>
      </ScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
