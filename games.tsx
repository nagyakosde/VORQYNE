import React, { useEffect, useRef, useState } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Image, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BrandMark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import { gamesBannerArtwork, vorqyneCoinArtwork } from '@/components/GamesArtwork';
import { runnerFrames } from '@/components/RunnerArtwork';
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
const MATCH_COLS = 7;
const MATCH_ROWS = 7;
const gems = [
  { icon: '◆', colors: ['#FF2EAA', '#FF7AD7'] },
  { icon: '●', colors: ['#7C3AED', '#A78BFA'] },
  { icon: '▲', colors: ['#2563EB', '#22D3EE'] },
  { icon: '■', colors: ['#F59E0B', '#FDE68A'] },
  { icon: '★', colors: ['#22C55E', '#86EFAC'] },
  { icon: '♥', colors: ['#EF4444', '#FDA4AF'] },
] as const;
function randomGem() { return Math.floor(Math.random() * gems.length); }
function createMatchBoard(): number[] {
  const board: number[] = [];
  for (let i = 0; i < MATCH_COLS * MATCH_ROWS; i++) {
    let gem = randomGem();
    while ((i % MATCH_COLS >= 2 && board[i - 1] === gem && board[i - 2] === gem) || (i >= MATCH_COLS * 2 && board[i - MATCH_COLS] === gem && board[i - MATCH_COLS * 2] === gem)) gem = randomGem();
    board.push(gem);
  }
  return board;
}
function findMatches(board: number[]): Set<number> {
  const matched = new Set<number>();
  for (let row = 0; row < MATCH_ROWS; row++) for (let col = 0; col < MATCH_COLS - 2; col++) {
    const i = row * MATCH_COLS + col;
    if (board[i] >= 0 && board[i] === board[i + 1] && board[i] === board[i + 2]) { matched.add(i); matched.add(i + 1); matched.add(i + 2); }
  }
  for (let col = 0; col < MATCH_COLS; col++) for (let row = 0; row < MATCH_ROWS - 2; row++) {
    const i = row * MATCH_COLS + col;
    if (board[i] >= 0 && board[i] === board[i + MATCH_COLS] && board[i] === board[i + MATCH_COLS * 2]) { matched.add(i); matched.add(i + MATCH_COLS); matched.add(i + MATCH_COLS * 2); }
  }
  return matched;
}
function collapseBoard(board: number[], matched: Set<number>): number[] {
  const next = [...board];
  matched.forEach(i => { next[i] = -1; });
  for (let col = 0; col < MATCH_COLS; col++) {
    const kept: number[] = [];
    for (let row = MATCH_ROWS - 1; row >= 0; row--) { const value = next[row * MATCH_COLS + col]; if (value >= 0) kept.push(value); }
    for (let row = MATCH_ROWS - 1, k = 0; row >= 0; row--, k++) next[row * MATCH_COLS + col] = k < kept.length ? kept[k] : randomGem();
  }
  return next;
}
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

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
  const [runnerOn, setRunnerOn] = useState(false);
  const [runnerFrame, setRunnerFrame] = useState(0);
  const [runnerY, setRunnerY] = useState(0);
  const [runnerSlide, setRunnerSlide] = useState(0);
  const [runnerScore, setRunnerScore] = useState(0);
  const [runnerCoins, setRunnerCoins] = useState(0);
  const [runnerObjects, setRunnerObjects] = useState<{id:number;x:number;kind:'coin'|'barrier'|'sign'}[]>([]);
  const runnerRef = useRef({y:0,vy:0,slide:0,tick:0,speed:5,coins:0,score:0,objects:[] as {id:number;x:number;kind:'coin'|'barrier'|'sign'}[],next:70});
  const runnerTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [matchBoard, setMatchBoard] = useState<number[]>(() => createMatchBoard());
  const [matchSelected, setMatchSelected] = useState(-1);
  const [matchScore, setMatchScore] = useState(0);
  const [matchBotScore, setMatchBotScore] = useState(0);
  const [matchTime, setMatchTime] = useState(60);
  const [matchRunning, setMatchRunning] = useState(false);
  const [matchMatched, setMatchMatched] = useState<Set<number>>(new Set());
  const [matchCombo, setMatchCombo] = useState(0);
  const matchBusy = useRef(false);
  const matchTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const matchState = useRef({ score: 0, bot: 0, running: false });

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
    return () => { alive = false; if (reactionTimer.current) clearTimeout(reactionTimer.current); if (runnerTimer.current) clearInterval(runnerTimer.current); if (matchTimer.current) clearInterval(matchTimer.current); };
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

  function endMatch() {
    if (matchTimer.current) clearInterval(matchTimer.current);
    matchTimer.current = null; matchState.current.running = false; setMatchRunning(false); setMatchSelected(-1);
    const { score, bot } = matchState.current;
    settle(score >= bot, `VORQYNE Match vége: te ${score}, bot ${bot} pont. ${score >= bot ? 'Te nyertél!' : 'A bot nyert.'}`);
  }
  function startMatch() {
    if (matchTimer.current) clearInterval(matchTimer.current);
    setMatchBoard(createMatchBoard()); setMatchSelected(-1); setMatchScore(0); setMatchBotScore(0); setMatchTime(60); setMatchCombo(0); setMatchMatched(new Set());
    matchState.current = { score: 0, bot: 0, running: true }; setMatchRunning(true);
    setResult('VORQYNE Match: cserélj szomszédos köveket, gyűjts 3 vagy több egyformát 60 másodperc alatt!');
    let seconds = 60;
    matchTimer.current = setInterval(() => {
      seconds -= 1; setMatchTime(seconds);
      if (seconds % 3 === 0) { matchState.current.bot += 30 + Math.floor(Math.random() * 70); setMatchBotScore(matchState.current.bot); }
      if (seconds <= 0) endMatch();
    }, 1000);
  }
  async function resolveMatch(board: number[]) {
    let current = board; let combo = 0; let gained = 0;
    while (matchState.current.running) {
      const matched = findMatches(current);
      if (!matched.size) break;
      combo += 1; gained += matched.size * 10 * combo;
      setMatchMatched(matched); setMatchCombo(combo);
      await sleep(280);
      current = collapseBoard(current, matched);
      setMatchBoard(current); setMatchMatched(new Set());
      await sleep(220);
    }
    if (gained) { matchState.current.score += gained; setMatchScore(matchState.current.score); setResult(`Találat! +${gained} pont${combo > 1 ? `, ${combo}× kombó` : ''}.`); }
    return gained;
  }
  async function tapGem(index: number) {
    if (!matchRunning || matchBusy.current) return;
    if (matchSelected < 0) { setMatchSelected(index); return; }
    if (matchSelected === index) { setMatchSelected(-1); return; }
    const a = matchSelected; const rowA = Math.floor(a / MATCH_COLS); const colA = a % MATCH_COLS;
    const rowB = Math.floor(index / MATCH_COLS); const colB = index % MATCH_COLS;
    if (Math.abs(rowA - rowB) + Math.abs(colA - colB) !== 1) { setMatchSelected(index); return; }
    matchBusy.current = true; setMatchSelected(-1);
    const swapped = [...matchBoard]; [swapped[a], swapped[index]] = [swapped[index], swapped[a]];
    setMatchBoard(swapped); await sleep(180);
    if (!findMatches(swapped).size) {
      setMatchBoard(matchBoard); setResult('Ez a csere nem ad találatot, próbálj másikat!');
      await sleep(160);
    } else {
      await resolveMatch(swapped);
    }
    matchBusy.current = false;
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


        <View style={{...card,overflow:'hidden',padding:0}}>
          <View style={{padding:16,paddingBottom:8}}>
            <Text style={{color:'white',fontSize:22,fontWeight:'900'}}>🏃 VORQYNE Futam</Text>
            <Text style={{color:'#B9B0C9',marginTop:5}}>Valósághű futó karakter: mozog a lába, keze és teste. Ugrás, csúszás, akadályok és VORQYNE COIN gyűjtés.</Text>
            <Text style={{color:'#FFD6F2',fontWeight:'900',marginTop:8}}>Pont: {runnerScore} · 🪙 {runnerCoins} VORQYNE COIN · Tét: {stake}</Text>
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
          <Text style={{ color: 'white', fontSize: 22, fontWeight: '900' }}>🧩 VORQYNE Match</Text>
          <Text style={{ color: '#B9B0C9', marginVertical: 8 }}>Match Master jellegű párbaj saját VORQYNE dizájnnal: cserélj szomszédos köveket, a találatok láncreakcióban pontot adnak. Tét: {stake} VORQYNE COIN.</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ color: '#FF7AD7', fontWeight: '900' }}>Te: {matchScore}</Text>
            <Text style={{ color: 'white', fontWeight: '900' }}>⏱ {matchTime} mp{matchCombo > 1 ? ` · ${matchCombo}× kombó` : ''}</Text>
            <Text style={{ color: '#7DD3FC', fontWeight: '900' }}>Bot: {matchBotScore}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {matchBoard.map((gem, index) => (
              <TouchableOpacity key={index} onPress={() => tapGem(index)} accessibilityRole="button" accessibilityLabel={`Kő ${index + 1}`} style={{ width: '13.2%', aspectRatio: 1, marginBottom: 5, opacity: matchMatched.has(index) ? 0.15 : 1, transform: [{ scale: matchMatched.has(index) ? 0.55 : matchSelected === index ? 1.14 : 1 }] }}>
                <LinearGradient colors={gems[gem].colors as unknown as [string, string]} style={{ flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', shadowColor: gems[gem].colors[0], shadowOpacity: matchSelected === index ? 0.95 : 0.35, shadowRadius: matchSelected === index ? 12 : 5, elevation: matchSelected === index ? 8 : 3 }}>
                  <Text style={{ color: 'white', fontSize: 21, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 4 }}>{gems[gem].icon}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity onPress={startMatch} accessibilityRole="button" accessibilityLabel="VORQYNE Match indítása" style={{ marginTop: 8 }}>
            <LinearGradient colors={['#FF2EAA', '#7C3AED', '#2563EB']} style={{ ...button, paddingVertical: 15 }}><Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>{matchRunning ? '↻ Új párbaj' : '▶ Match párbaj indítása'}</Text></LinearGradient>
          </TouchableOpacity>
        </View>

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
