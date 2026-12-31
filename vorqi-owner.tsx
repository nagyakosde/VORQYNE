import {useAppTheme} from '@/lib/appTheme';
// OWNER-only VORQI panel — felhasználónak nem jelenik meg.
import {C} from '@/lib/theme';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, Share, StatusBar, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { VorqiAvatarView } from './components/VorqiAvatar';
import { VEYRA_AVATAR_URI } from './components/VeyraAvatarArtwork';
// @ts-ignore — tiszta JS modul, zárakkal (allowlist forrás, csak javaslat)
import { VORQI_TRUSTED_SOURCES, VORQI_APPROVED_KNOWLEDGE, VORQI_LEARNING_GOALS, collectKnowledge, collectOpenWebKnowledge, pruneHandledDuplicates } from './lib/vorqiSelfLearn';
// @ts-ignore — OWNER parancsok tudásbázis alapján
import { VORQI_OWNER_COMMANDS, ownerReply } from './lib/vorqiOwnerCommands';
// @ts-ignore — VORQI memória és célok, OWNER panelben szerkeszthető alapokkal
import { VORQI_CORE_GOALS, createVorqiMemory, sanitizeVorqiMemory, updateGoal, addMemoryEntry, removeMemoryEntry, bindProposalToGoal, isGoalEnabled, longTermMemoryStatus } from './lib/vorqiMemory';
// @ts-ignore — VORQI önmodell: identitás, belső állapot, folytonosság, önreflexió
import { buildSelfModel, selfReflection, addReflection, touchContinuity, sanitizeContinuity } from './lib/vorqiSelfModel';
// @ts-ignore — felhasználói közös tudás kapcsoló
import { VORQI_SHARED_KNOWLEDGE_KEY } from './lib/vorqiSharedKnowledge';
// @ts-ignore — Veyra figyelő felület OWNER panelben
import { buildVeyraWatch, veyraWatchSummary, buildVeyraPresence, addVeyraMessage, sanitizeVeyraMessages, veyraActivity, buildVeyraMonitor, VEYRA_MONITOR_LIMIT, chairDecision } from './lib/vorqiVeyraWatch';
// @ts-ignore — Veyra híd Supabase szinkron, secret kliensben nincs
import { syncVeyraBridge, sendBridgeMessage, sendBridgeApproval, fetchBridgeMessages, mergeBridgeMessages, sendProposalForReview, fetchVeyraDecisions, applyVeyraDecisions, isPendingProposal, VEYRA_BRIDGE_LIMIT } from './lib/vorqiVeyraBridge';
// @ts-ignore — Veyra ügyeleti előellenőrzés biztonságos határral
import { veyraDutyPreReview, appendDutyLog, VEYRA_DUTY_LIMIT } from './lib/vorqiVeyraDuty';
// @ts-ignore — vegyes gyűjtés óránként, napi naplóval
import { VORQI_MIXED_COLLECT_KEY, VORQI_MIXED_LIMITS, defaultMixedState, sanitizeMixedState, isMixedDue, recordMixedRun, mixedDailyLogText, dayKey } from './lib/vorqiMixedCollect';
// @ts-ignore — VORQI vezérlőkapu: sík/eszköz allowlist, titokszűrés, jóváhagyás nem hamisítható
import { gateProposals, VORQI_GATE_STATUS_TEXT } from './lib/vorqiController';
import { OwnerBadge } from '@/components/OwnerBadge';
import { GeminiDecisionButtons, GeminiQuickChip, GeminiSwitch, AccordionCard } from '@/components/PremiumUI';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { TOKENS, DOCK_HEIGHT, scrollBottomPadding } from '@/lib/tokens';
import { LinearGradient } from 'expo-linear-gradient';
const KEY = '@vorqyne/vorqi-shadow-config';
const PKEY = '@vorqyne/vorqi-proposals';
const MKEY = '@vorqyne/vorqi-memory';
const CKEY = '@vorqyne/vorqi-continuity';
const DKEY = '@vorqyne/veyra-duty-log';
const VMKEY = '@vorqyne/veyra-messages';
function proposalFile(x: any) {
  return ['# VORQI javaslat — OWNER fájl', '', `Cím: ${x.title || 'Javaslat'}`, `Típus: ${x.kind || 'improvement'}`, `Státusz: ${x.status || 'pending_owner_and_veyra'}`, `Lekérdezve: ${x.createdAt ? new Date(x.createdAt).toLocaleString('hu-HU') + ' (helyi idő)' : 'ismeretlen (régi javaslat)'}`, '', '## Pontos javaslat', x.detail || '', '', '## Kód / lefejtés', x.code || '(VORQI még nem küldött kódot — beépítés tilos)', '', '## Ákos jóváhagyása', x.ownerApprovalText || '(még nincs)', x.ownerApprovedAt ? `Jóváhagyva: ${new Date(x.ownerApprovedAt).toLocaleString('hu-HU')} (helyi idő)` : '', '', '## Veyra felülvizsgálata', x.veyraReviewedAt ? `Felülvizsgálva: ${x.veyraReviewedAt}` : '(automatikus ellenőrzésre hídon elküldve, Veyra döntése várható)', '', '## Tesztek', x.testsPassed ? 'Zöld' : '(még nincs zöld teszt)', '', 'Szabály: beépítés csak Ákos jóváhagyása + Veyra felülvizsgálata + zöld tesztek után.'].join('\n');
}
// Nyers URL/JSON nem kerül hatalmas buborékba: rövid összefoglaló,
// részletek lenyithatóan (Gemini P0, 2026-12-30).
export function sanitizeChatText(text: string): string {
  return String(text || '')
    .replace(/https?:\/\/\S+/g, '[link]')
    .replace(/\{[^}]{40,}\}/g, '[részletek]')
    .replace(/\s+/g, ' ')
    .trim();
}
function SanitizedMessageText({ text, color }: { text: string; color: string }) {
  const [open, setOpen] = useState(false);
  const clean = sanitizeChatText(text);
  const long = clean.length > 280;
  return (<View>
    <Text style={{ color, marginTop: 4, lineHeight: 21, flexShrink: 1 }}>{open || !long ? clean : clean.slice(0, 280) + '…'}</Text>
    {long ? <TouchableOpacity onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel="Részletek"><Text style={{ color: TOKENS.colors.accentCyan, fontWeight: '800', marginTop: 6 }}>{open ? 'Részletek elrejtése' : 'Részletek'}</Text></TouchableOpacity> : null}
  </View>);
}
export default function VorqiOwner({ view = 'panel' }: { view?: 'panel' | 'fotel' }) {
 useAppTheme();
  const isFotel = view === 'fotel';
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0) + 8;
  const bottomPad = DOCK_HEIGHT + insets.bottom + 16;
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'off' | 'shadow'>('off');
  const [strictness, setStrictness] = useState<'lenient' | 'balanced' | 'strict'>('lenient');
  const [proposals, setProposals] = useState<any[]>([]);
  const proposalsRef = useRef<any[]>([]);
  useEffect(() => { proposalsRef.current = proposals; }, [proposals]);
  const [approval, setApproval] = useState<Record<number, string>>({});
  const [chat, setChat] = useState<any[]>([]); const [msg, setMsg] = useState('');
  const [visibleChatCount, setVisibleChatCount] = useState(20);
  const chatScrollRef = useRef<any>(null);
  useEffect(() => { const t = setTimeout(() => chatScrollRef.current?.scrollToEnd({ animated: true }), 80); return () => clearTimeout(t); }, [chat.length]);
  const [learnMsg, setLearnMsg] = useState('');
  const [mixed, setMixed] = useState<any>(() => defaultMixedState());
  const mixedRunning = useRef(false);
  const [mixedBusy, setMixedBusy] = useState(false);
  const [collectBusy, setCollectBusy] = useState('');
  const [memory, setMemory] = useState<any>(() => createVorqiMemory());
  const [memoryText, setMemoryText] = useState('');
  const [memoryMsg, setMemoryMsg] = useState('');
  const [goalNotes, setGoalNotes] = useState<Record<string, string>>({});
  const [continuity, setContinuity] = useState<any>(null);
  const [reflectionMsg, setReflectionMsg] = useState('');
  const [sharedEnabled, setSharedEnabled] = useState(true);
  const [memoryPublic, setMemoryPublic] = useState(false);
  const [dutyLog, setDutyLog] = useState<any[]>([]);
  const [dutyMsg, setDutyMsg] = useState('');
  const [veyraMessages, setVeyraMessages] = useState<any[]>([]);
  const [showMonitor, setShowMonitor] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMemorySection, setShowMemorySection] = useState(false);
  const [showGoalsSection, setShowGoalsSection] = useState(false);
  const [showApproval, setShowApproval] = useState(false);
  const [showBridge, setShowBridge] = useState(false);
  const veyraChatScrollRef = useRef<any>(null);
  useEffect(() => { const t = setTimeout(() => veyraChatScrollRef.current?.scrollToEnd({ animated: true }), 80); return () => clearTimeout(t); }, [veyraMessages.length]);
  const [chairWorking, setChairWorking] = useState(false);
  const [bridgeMsg, setBridgeMsg] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const syncApprovalToBridge = async (list: any[], index: number, oid: string) => {
    const x = list[index];
    if (!x || !oid) return { list, sent: { ok: false, error: 'nincs bejelentkezett OWNER' } };
    const ok = x.bridgeDecision ? x.bridgeDecision === 'approved' : String(x.status || '').includes('approved');
    const sent = await (sendBridgeApproval as any)(supabase, oid, x, ok);
    const next = list.map((y: any, j: number) => j === index ? { ...y, bridgeSyncPending: !sent.ok, bridgeSyncedAt: sent.ok ? new Date().toISOString() : y.bridgeSyncedAt, bridgeSyncError: sent.ok ? '' : sent.error } : y);
    setProposals(next); await AsyncStorage.setItem(PKEY, JSON.stringify(next));
    return { list: next, sent };
  };
  // Automatikus Veyra-ellenőrzés: függő javaslat hídba megy Ákos továbbítása
  // nélkül, Veyra döntése visszaolvasva automatikusan alkalmazódik.
  const autoReviewSync = async (list: any[], oid: string) => {
    if (!oid) return list;
    let next = list;
    try {
      const dec = await (fetchVeyraDecisions as any)(supabase, oid);
      if (dec.ok && dec.decisions.length) {
        const applied = (applyVeyraDecisions as any)(next, dec.decisions);
        if (applied.applied) { next = applied.proposals; setLearnMsg(`Veyra automatikusan eldöntött ${applied.applied} javaslatot hídon (jóváhagyva/elutasítva), Ákos gombnyomása nélkül alkalmazva.`); }
      }
    } catch {}
    for (let idx = 0; idx < next.length; idx++) {
      const x = next[idx];
      if (!(isPendingProposal as any)(x) || x.bridgeReviewSentAt) continue;
      const sent = await (sendProposalForReview as any)(supabase, oid, x);
      next = next.map((y: any, j: number) => j === idx ? { ...y, bridgeReviewSentAt: sent.ok ? new Date().toISOString() : y.bridgeReviewSentAt, bridgeReviewError: sent.ok ? '' : sent.error } : y);
    }
    if (JSON.stringify(next) !== JSON.stringify(list)) { setProposals(next); await AsyncStorage.setItem(PKEY, JSON.stringify(next)); }
    return next;
  };
  // Nyitott panelben is frissüljön Veyra döntése (2026-12-30 elakadás javítása):
  // eddig csak panelnyitáskor/gyűjtéskor olvasta vissza, ezért nyitva hagyott
  // képernyőn a döntés nem jelent meg. 15 mp polling, átfedés nélkül.
  const autoReviewBusy = useRef(false);
  useEffect(() => { if (isFotel || isOwner !== true || !ownerId) return undefined;
    let alive = true;
    const poll = async () => { if (!alive || autoReviewBusy.current) return;
      if (!proposalsRef.current.some((x: any) => (isPendingProposal as any)(x))) return;
      autoReviewBusy.current = true;
      try { await autoReviewSync(proposalsRef.current, ownerId); } catch {} finally { autoReviewBusy.current = false; } };
    const timer = setInterval(poll, 15000);
    return () => { alive = false; clearInterval(timer); };
  }, [isFotel, isOwner, ownerId]);
  const veyraBob = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(veyraBob, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.timing(veyraBob, { toValue: 0, duration: 1400, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [veyraBob]);
  // Híd polling: fotel nyitva 15 mp-enként olvassa Veyra válaszait Supabase hídból.
  useEffect(() => { if (!isFotel || isOwner !== true || !ownerId) return undefined;
    let alive = true;
    const poll = async () => { const r = await (fetchBridgeMessages as any)(supabase, ownerId);
      if (!alive || !r.ok) return;
      setVeyraMessages((prev: any[]) => { const merged = mergeBridgeMessages(prev, r.messages);
        if (JSON.stringify(merged) !== JSON.stringify(prev)) AsyncStorage.setItem(VMKEY, JSON.stringify(merged)).catch(() => {});
        return merged; }); };
    poll();
    const timer = setInterval(poll, 15000);
    return () => { alive = false; clearInterval(timer); };
  }, [isFotel, isOwner, ownerId]);
  const [veyraMsgText, setVeyraMsgText] = useState('');
  const [veyraMsgInfo, setVeyraMsgInfo] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [showApprovedLog, setShowApprovedLog] = useState(false);
  const [showRejectedLog, setShowRejectedLog] = useState(false);
  const [gh, setGh] = useState('GitHub: ellenőrzés…');
  const [sb, setSb] = useState('Supabase: ellenőrzés…');
  useEffect(() => { (async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) { setIsOwner(false); return; }
    setOwnerId(data.user.id);
    const { data: p } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
    setIsOwner(p?.role === 'owner');
    setSb(p ? 'Supabase: elérhető (csak olvasás)' : 'Supabase: nincs válasz');
    try { const ch = await AsyncStorage.getItem('@vorqyne/vorqi-owner-chat'); if (ch) setChat(JSON.parse(ch)); } catch {}
    try { const pr = await AsyncStorage.getItem(PKEY); if (pr) { const cleaned = pruneHandledDuplicates(JSON.parse(pr)); let list = cleaned.proposals; setProposals(list); if (cleaned.removed) await AsyncStorage.setItem(PKEY, JSON.stringify(list));
      if (p?.role === 'owner') { for (let idx = 0; idx < list.length; idx++) { if (list[idx]?.bridgeSyncPending) { const r = await syncApprovalToBridge(list, idx, data.user.id); list = r.list; } } list = await autoReviewSync(list, data.user.id); } } } catch {}
    try { const mm = await AsyncStorage.getItem(MKEY); const clean = sanitizeVorqiMemory(mm ? JSON.parse(mm) : null); setMemory(clean); setGoalNotes(Object.fromEntries(clean.goals.map((g: any) => [g.id, g.note || '']))); if (!mm) await AsyncStorage.setItem(MKEY, JSON.stringify(clean)); } catch {}
    try { const cc = await AsyncStorage.getItem(CKEY); const touched = touchContinuity(sanitizeContinuity(cc ? JSON.parse(cc) : null)); setContinuity(touched); await AsyncStorage.setItem(CKEY, JSON.stringify(touched)); } catch {}
    try { const dl = await AsyncStorage.getItem(DKEY); if (dl) setDutyLog(JSON.parse(dl)); } catch {}
    try { const vm = await AsyncStorage.getItem(VMKEY); if (vm) setVeyraMessages(sanitizeVeyraMessages(JSON.parse(vm))); } catch {}
    try { const sh = await AsyncStorage.getItem(VORQI_SHARED_KNOWLEDGE_KEY); setSharedEnabled(sh !== 'off'); } catch {}
    try { const mx = await AsyncStorage.getItem(VORQI_MIXED_COLLECT_KEY); if (mx) setMixed(sanitizeMixedState(JSON.parse(mx))); } catch {}
    try { const raw = await AsyncStorage.getItem(KEY); if (raw) { const c = JSON.parse(raw); setMode(c.mode === 'shadow' ? 'shadow' : 'off'); setStrictness(c.strictness || 'lenient'); } } catch {}
    try { const r = await fetch('https://api.github.com/repos/nagyakosde/VORQYNE/commits/feature/android-eas-updates'); const j = await r.json(); setGh('GitHub: ' + String(j.sha || '').slice(0, 7) + ' · elérhető'); } catch { setGh('GitHub: nem elérhető'); }
  })(); }, []);
  const save = async (m: typeof mode, s: typeof strictness) => { setMode(m); setStrictness(s);
    await AsyncStorage.setItem(KEY, JSON.stringify({ mode: m, strictness: s, shadowOnly: true, autoSanction: false, autoPermanentBan: false, autoCodeDeploy: false })); };
  const saveProposals = async (next: any[]) => { const cleaned = pruneHandledDuplicates(next).proposals; setProposals(cleaned); await AsyncStorage.setItem(PKEY, JSON.stringify(cleaned)); };
  const decide = async (i: number, ok: boolean) => {
    const next = proposals.map((x, j) => j === i ? { ...x, status: ok ? 'owner_approved_pending_veyra' : 'rejected_by_owner', ownerApprovedAt: ok ? new Date().toISOString() : x.ownerApprovedAt, ownerApprovalText: approval[i] || x.ownerApprovalText || '', bridgeDecision: ok ? 'approved' : 'rejected', bridgeSyncPending: true, bridgeSyncedAt: '' } : x);
    await saveProposals(next);
    const { sent } = await syncApprovalToBridge(next, i, ownerId);
    const msg = sent.ok ? (ok ? '✓ Jóváhagyás azonnal elküldve Veyrának hídon (cím + forrás + kivonat). Napi beépítés ebből dolgozik.' : '✕ Elutasítás azonnal elküldve Veyrának hídon.') : '⏳ Döntés helyben mentve, hídba küldés függőben (' + sent.error + '). Panel következő nyitásakor automatikusan újrapróbálja.';
    setLearnMsg(msg); setDutyMsg(msg); setBridgeMsg(msg);
  };
  const saveMemory = async (next: any) => { setMemory(next); await AsyncStorage.setItem(MKEY, JSON.stringify(next)); };
  const toggleGoal = async (goalId: string) => { const r = updateGoal(memory, goalId, { enabled: !isGoalEnabled(memory, goalId) }); await saveMemory(r.memory); setMemoryMsg(r.error || 'Cél frissítve.'); };
  const saveGoalNote = async (goalId: string) => { const r = updateGoal(memory, goalId, { note: goalNotes[goalId] || '' }); await saveMemory(r.memory); setMemoryMsg('Céljegyzet mentve.'); };
  const addMemory = async () => { const r = addMemoryEntry(memory, { text: memoryText }); if (r.error) { setMemoryMsg(r.error); return; } const next = memoryPublic && r.entry ? { ...r.memory, entries: r.memory.entries.map((e: any) => e.id === r.entry.id ? { ...e, public: true } : e) } : r.memory; await saveMemory(next); setMemoryText(''); setMemoryMsg(memoryPublic ? 'Nyilvános memóriába mentve, felhasználói VORQI használhatja.' : 'Memóriába mentve, csak OWNER látja.'); };
  const runVeyraDuty = async () => { setChairWorking(true); setTimeout(() => setChairWorking(false), 2500); const r = veyraDutyPreReview(proposals); await saveProposals(r.proposals);
    const nextLog = appendDutyLog(dutyLog, r.log); setDutyLog(nextLog); await AsyncStorage.setItem(DKEY, JSON.stringify(nextLog));
    setDutyMsg(`Veyra ügyeleti előellenőrzés kész: ${r.preChecked} alacsony kockázatú előellenőrizve, ${r.escalated} kritikus Ákos jóváhagyására jelölve. ${r.note}`); };
  const decideFromChair = async (index: number, approve: boolean) => {
    const result = chairDecision(proposals, index, approve);
    if (result.error) { setDutyMsg('Fotel döntés: ' + result.error); return; }
    const marked = result.proposals.map((x: any, j: number) => j === index ? { ...x, bridgeDecision: approve ? 'approved' : 'rejected', bridgeSyncPending: true, bridgeSyncedAt: '' } : x);
    await saveProposals(marked);
    const nextLog = appendDutyLog(dutyLog, [result.logEntry]); setDutyLog(nextLog);
    await AsyncStorage.setItem(DKEY, JSON.stringify(nextLog));
    const { sent } = await syncApprovalToBridge(marked, index, ownerId);
    setDutyMsg((approve ? 'Jóváhagyás Veyra fotelből naplózva. Beépítés csak Veyra ellenőrzés + zöld teszt után.' : 'Elutasítás Veyra fotelből naplózva.') + (sent.ok ? ' Döntés azonnal hídba küldve Veyrának.' : ' Hídba küldés függőben (' + sent.error + '), panel nyitásakor újrapróbálja.'));
  };
  const syncBridge = async (watch: any) => { setChairWorking(true);
    const r = await (syncVeyraBridge as any)(supabase, { ownerId, messages: veyraMessages, dutyLog, watch });
    setChairWorking(false);
    setBridgeMsg(r.ok ? `Veyra híd szinkron kész: ${r.synced} sor elküldve.` : 'Veyra híd még nem aktív: ' + r.error + ' Üzenet/jóváhagyás helyben naplózva marad.'); };
  const sendVeyraMessage = async () => { const r = addVeyraMessage(veyraMessages, veyraMsgText); if (r.error) { setVeyraMsgInfo(r.error); return; }
    setVeyraMsgText('');
    const sent = await (sendBridgeMessage as any)(supabase, ownerId, (r.entry as any).text);
    const next = sent.ok ? r.messages.map((m: any) => m.id === (r.entry as any).id ? { ...m, bridgeId: sent.id, status: 'hídba elküldve · Veyra ellenőrzésére vár' } : m) : r.messages;
    setVeyraMessages(next); await AsyncStorage.setItem(VMKEY, JSON.stringify(next));
    setVeyraMsgInfo(sent.ok ? 'Üzenet elküldve Veyrának hídon. Válasza rendszeres ellenőrzés után itt jelenik meg, nem azonnal.' : 'Híd küldés nem sikerült: ' + sent.error + ' Üzenet helyben naplózva marad.'); };
  const localClock = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`; };
  const runMixedCollect = async (force = false) => {
    if (mixedRunning.current) { if (force) setLearnMsg(`⏳ Vegyes gyűjtés már fut (${localClock()} helyi idő), várd meg a végét.`); return; }
    if (force) { setMixedBusy(true); setLearnMsg(`⏳ Vegyes gyűjtés indult ${localClock()} helyi időkor… keresés és forrásellenőrzés folyik, ez néhány másodperc.`); }
    let state = mixed;
    try { const mx = await AsyncStorage.getItem(VORQI_MIXED_COLLECT_KEY); if (mx) state = sanitizeMixedState(JSON.parse(mx)); } catch {}
    if (!force && !isMixedDue(state)) return;
    mixedRunning.current = true; setMixedBusy(true);
    try {
      let current: any[] = proposals;
      try { const pr = await AsyncStorage.getItem(PKEY); if (pr) current = pruneHandledDuplicates(JSON.parse(pr)).proposals; } catch {}
      const roundNo = Object.values(state.days || {}).reduce((a: number, d: any) => a + (Number(d?.runs) || 0), 0);
      const r = await collectOpenWebKnowledge({ existingProposals: current, maxPerGoal: VORQI_MIXED_LIMITS.maxPerGoal, maxTotal: VORQI_MIXED_LIMITS.maxPerRun, round: roundNo } as any);
      const gatedMixed = gateProposals(r.proposals); if (gatedMixed.accepted.length || gatedMixed.quarantinedItems.length) { const mergedMixed = [...[...gatedMixed.accepted, ...gatedMixed.quarantinedItems].map((x: any) => bindProposalToGoal(x, memory)), ...current]; await saveProposals(mergedMixed); if (ownerId) await autoReviewSync(mergedMixed, ownerId); }
      const next = recordMixedRun(state, r);
      setMixed(next); await AsyncStorage.setItem(VORQI_MIXED_COLLECT_KEY, JSON.stringify(next));
      setLearnMsg(`✅ Vegyes gyűjtés kész ${localClock()} helyi időkor: ${r.proposals.length} új javaslat ebben a körben. ` + mixedDailyLogText(next) + (r.proposals.length ? ' Új javaslat lent, kezelésre vár.' : ' Ebben a körben nem volt új forrás; következő nyomásra másik kereséssel próbálja.') + ' Csak javaslat, karanténnal.');
    } catch (e: any) {
      const next = recordMixedRun(state, { proposals: [], skipped: [], errors: [String(e?.message || e)] });
      setMixed(next); await AsyncStorage.setItem(VORQI_MIXED_COLLECT_KEY, JSON.stringify(next)).catch(() => {});
      setLearnMsg('Vegyes gyűjtés hiba: ' + String(e?.message || e));
    } finally { mixedRunning.current = false; setMixedBusy(false); }
  };
  // Óránkénti vegyes gyűjtés app nyitva/előtérben; bezárt appot Android megállíthatja, nyitáskor pótol.
  useEffect(() => { if (isOwner !== true) return undefined;
    runMixedCollect(false);
    const timer = setInterval(() => { runMixedCollect(false); }, 60000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner]);
  const collectSelfLearn = async () => { if (collectBusy) return; setCollectBusy('trusted'); setLearnMsg('⏳ Tudásgyűjtés ellenőrzött forrásokból…');
    try { const r = await collectKnowledge({ existingProposals: proposals } as any);
      const gated = gateProposals(r.proposals); if (gated.accepted.length || gated.quarantinedItems.length) { const merged = [...[...gated.accepted, ...gated.quarantinedItems].map((x: any) => bindProposalToGoal(x, memory)), ...proposals]; await saveProposals(merged); if (ownerId) await autoReviewSync(merged, ownerId); }
      const skippedCount = (r.skipped || []).length;
      setLearnMsg(r.proposals.length ? `Kész: ${r.proposals.length} új tudásjavaslat fájl érkezett ide jóváhagyásra, ${skippedCount} már kezelt forrás kihagyva. Tudásbázisba csak jóváhagyásod + Veyra ellenőrzése után kerül, automatikusan semmi.${r.errors.length ? ' Hibák: ' + r.errors.join('; ') : ''}` : `Kész: nincs új tudásjavaslat, ${skippedCount} már kezelt forrás kihagyva (jóváhagyott/elutasított/karantén vagy már kezelésre vár).${r.errors.length ? ' Hibák: ' + r.errors.join('; ') : ''}`);
    } catch (e: any) { setLearnMsg('Tudásgyűjtés hiba: ' + String(e?.message || e)); } finally { setCollectBusy(''); } };
  const collectOpenWeb = async () => { if (collectBusy) return; setCollectBusy('openweb'); setLearnMsg('⏳ Szabad internetes tudásgyűjtés célokhoz kötve… (kézi indítás, max 8 javaslat)');
    try { const r = await collectOpenWebKnowledge({ existingProposals: proposals } as any);
      const gated = gateProposals(r.proposals); if (gated.accepted.length || gated.quarantinedItems.length) { const merged = [...[...gated.accepted, ...gated.quarantinedItems].map((x: any) => bindProposalToGoal(x, memory)), ...proposals]; await saveProposals(merged); if (ownerId) await autoReviewSync(merged, ownerId); }
      const skippedCount = (r.skipped || []).length;
      const quarantined = r.proposals.filter((x: any) => x.status === 'quarantined').length;
      setLearnMsg(`Kész: ${r.proposals.length} szabad webes javaslat fájl érkezett (${quarantined} karanténban), ${skippedCount} már kezelt forrás kihagyva. Szabad web nem ellenőrzött: tudásbázisba csak jóváhagyásod + Veyra ellenőrzése + zöld teszt után kerül, automatikusan semmi.${r.errors.length ? ' Hibák: ' + r.errors.join('; ') : ''}`);
    } catch (e: any) { setLearnMsg('Szabad webes tudásgyűjtés hiba: ' + String(e?.message || e)); } finally { setCollectBusy(''); } };
  const sendOwnerMsg = async (preset?: string) => { const t = (preset || msg).trim(); if (!t) return;
    const reply = ownerReply(t, { github: gh, supabase: sb, mode, strictness,
      pendingCount: proposals.filter((x: any) => !String(x.status || '').includes('approved') && !String(x.status || '').includes('rejected') && x.status !== 'quarantined').length,
      approvedCount: proposals.filter((x: any) => String(x.status || '').includes('approved')).length,
      rejectedCount: proposals.filter((x: any) => String(x.status || '').includes('rejected') || x.status === 'quarantined').length,
      knowledgeTitles: VORQI_APPROVED_KNOWLEDGE.map((k: any) => k.title) });
    const next = [...chat, { from: 'Ákos', text: t, at: new Date().toISOString() }, { from: 'VORQI', text: reply, at: new Date().toISOString() }];
    setChat(next); setMsg(''); await AsyncStorage.setItem('@vorqyne/vorqi-owner-chat', JSON.stringify(next)); };
  if (isOwner !== true) return <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><Text style={{ color:C.muted, padding: 20, paddingTop: topPad }}>Ez az oldal csak OWNER jogosultsággal érhető el. Nem OWNER felhasználó nem láthatja és nem érheti el.</Text></SafeAreaView>;
  const btn = (label: string, active: boolean, onPress: () => void, disabled = false) => (
    <TouchableOpacity key={label} disabled={disabled} onPress={onPress} style={{ padding: 14, borderRadius: 16, marginBottom: 8, opacity: disabled ? 0.35 : 1, backgroundColor: active ? '#16213D' : 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: active ? 'rgba(245,158,11,0.65)' : 'rgba(157,77,221,0.45)' }}>
      <Text style={{ color:C.white, fontWeight: '800' }}>{label}</Text></TouchableOpacity>);
  const smallBtn = (label: string, onPress: () => void) => (
    <TouchableOpacity key={label} onPress={onPress} style={{ alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, marginBottom: 8, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(157,77,221,0.55)' }}>
      <Text style={{ color: '#FAFCFE', fontWeight: '700', fontSize: 13 }}>{label}</Text></TouchableOpacity>);
  return <SafeAreaView style={{ flex: 1, backgroundColor:C.bg, paddingTop: topPad }}><AuroraBackdrop /><KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={topPad} style={{ flex: 1 }}><ScrollView contentContainerStyle={{ padding: 18, paddingTop: 6, paddingBottom: bottomPad }} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
    {isFotel ? (<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
      <Animated.View style={{ width: 56, height: 56, borderRadius: 28, overflow: 'hidden', borderWidth: 3, borderColor: '#F59E0B', backgroundColor:C.panel2, transform: [{ translateY: veyraBob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }}>
        <Image source={{ uri: VEYRA_AVATAR_URI }} resizeMode="cover" accessibilityLabel="Veyra avatar" style={{ width: '100%', height: '100%', aspectRatio: 1 }} />
      </Animated.View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}><Text style={{ color:C.white, fontSize: 22, fontWeight: '900' }}>Veyra fotel</Text><OwnerBadge role="owner" height={22}/></View>
        <Text style={{ color:C.muted, marginTop: 3 }}>Csak neked látható</Text>
      </View>
      <Text style={{ color: '#22D3EE', fontWeight: '900' }}>● Figyel</Text>
    </View>) : (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
      <View style={{ borderRadius: 999, borderWidth: 3, borderColor: '#F59E0B', padding: 2 }}><VorqiAvatarView state="idle" size={58} /></View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color:C.white, fontSize: 26, fontWeight: '900' }}>VORQI</Text><OwnerBadge role="owner" height={22}/></View>
        <Text style={{ color:C.muted, marginTop: 3 }}>Háttér mód · csak neked látható</Text>
      </View>
      <Text style={{ color: mode === 'shadow' ? '#22D3EE' : '#A79DB8', fontWeight: '900' }}>{mode === 'shadow' ? '● Aktív' : '○ Inaktív'}</Text>
    </View>)}
    {!isFotel ? (<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
      {([['Háttér mód', mode === 'shadow'], ['Vegyes gyűjtés', Boolean(mixed.enabled)], ['Közös tudás', sharedEnabled]] as const).map(([label, on]) => (
        <View key={label} style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, backgroundColor: on ? 'rgba(34,211,238,0.14)' : 'rgba(148,140,165,0.16)', borderWidth: 1, borderColor: on ? '#22D3EE' : '#6E6480' }}>
          <Text style={{ color: on ? '#22D3EE' : '#A79DB8', fontWeight: '900', fontSize: 12 }}>{label}: {on ? '● Aktív' : '○ Inaktív'}</Text>
        </View>))}
      <View style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, backgroundColor: 'rgba(34,211,238,0.14)', borderWidth: 1, borderColor: '#22D3EE' }}>
        <Text style={{ color: '#22D3EE', fontWeight: '900', fontSize: 12 }}>Célok: ● Aktív {VORQI_CORE_GOALS.filter((g: any) => isGoalEnabled(memory, g.id)).length}/{VORQI_CORE_GOALS.length}</Text>
      </View>
    </View>) : null}
    {!isFotel ? (<View>
    <View style={{ borderRadius: 22, backgroundColor: 'rgba(13,19,38,0.72)', padding: 14, borderWidth: 1, borderColor: 'rgba(157,77,221,0.55)' }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}><Text style={{ color:C.white, fontWeight: '900', fontSize: 17 }}>OWNER csevegés</Text><Text style={{ color:C.muted }}>egy ablak</Text></View>
    <View style={{ height: 360, borderRadius: 16, backgroundColor:C.bg, padding: 8, marginBottom: 4 }}>
      <ScrollView ref={chatScrollRef} nestedScrollEnabled showsVerticalScrollIndicator contentContainerStyle={{ paddingBottom: 4 }}>
        {chat.length > visibleChatCount ? btn(`Korábbi üzenetek betöltése (${chat.length - visibleChatCount} régebbi)`, false, () => setVisibleChatCount((n) => n + 20)) : null}
        {chat.length === 0 ? <View style={{padding:12,borderRadius:16,backgroundColor:'rgba(15,23,42,0.88)',alignSelf:'flex-start',maxWidth:'88%'}}><Text style={{color:'#22D3EE',fontWeight:'900'}}>VORQI</Text><Text style={{color:C.white,marginTop:4}}>Szia Ákos! Kérdezz magyarul, vagy válassz parancsot.</Text></View> : null}
        {chat.slice(-visibleChatCount).map((c:any,i:number,arr:any[])=>(<View key={`${c.at || ''}-${i}`} style={{padding:12,borderRadius:16,marginBottom:8,maxWidth:'88%',alignSelf:c.from==='Ákos'?'flex-end':'flex-start',backgroundColor:c.from==='Ákos'?'rgba(13,19,38,0.72)':(i===arr.length-1?'rgba(157,77,221,0.28)':'rgba(15,23,42,0.88)'),borderWidth:1,borderColor:c.from==='Ákos'?'#F59E0B':(i===arr.length-1?'#EC4899':'rgba(157,77,221,0.65)'),overflow:'hidden'}}><LinearGradient pointerEvents="none" colors={c.from==='Ákos'?['rgba(34,211,238,0.18)','rgba(236,72,153,0.14)']:['rgba(157,77,221,0.22)','rgba(15,23,42,0.88)']} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/><Text style={{color:'#22D3EE',fontWeight:'900'}}>{c.from}{c.from==='VORQI'&&i===arr.length-1?' · most válaszolt':''}</Text><SanitizedMessageText text={c.text} color={C.white} /></View>))}
      </ScrollView>
    </View>
    <Text style={{ color:C.muted, marginBottom: 8 }}>Parancsra kattintva válasz azonnal itt jelenik meg, automatikusan ide görgetek.</Text>
    <Text style={{ color:C.muted, fontWeight: '900', marginBottom: 8 }}>Parancsok</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
      {VORQI_OWNER_COMMANDS.map((c: any) => (<TouchableOpacity key={c.label} onPress={() => sendOwnerMsg(c.label)} accessibilityRole="button" accessibilityLabel={c.label} style={{ width: '48%', paddingVertical: 10, paddingHorizontal: 10, borderRadius: 14, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: TOKENS.colors.border, alignItems: 'center' }}><Text numberOfLines={2} style={{ color:C.white, fontWeight: '800', textAlign: 'center' }}>{c.label}</Text></TouchableOpacity>))}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <TextInput value={msg} onChangeText={setMsg} placeholder="Írj VORQI-nak magyarul…" placeholderTextColor="#B9C2DC" multiline style={{ flex: 1, color:C.white, backgroundColor:'rgba(13,17,38,0.92)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(157,77,221,0.65)', padding: 13, minHeight: 52 }} />
      <TouchableOpacity onPress={() => sendOwnerMsg()} accessibilityRole="button" accessibilityLabel="Küldés VORQI-nak" style={{ width: 52, height: 52, borderRadius: 26, overflow: 'hidden' }}><LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color:'#FFFFFF', fontSize: 22, fontWeight: '900' }}>➤</Text></LinearGradient></TouchableOpacity>
    </View>
    </View>
    </View>) : null}
    {isFotel ? (() => { const watchModel = buildSelfModel({ memory, proposals, mode, strictness, continuity, knowledgeCount: VORQI_APPROVED_KNOWLEDGE.length } as any);
      const watch = buildVeyraWatch({ selfModel: watchModel, memory, proposals, continuity, chat, learnMsg, sharedEnabled } as any);
      return (<View>
    {(() => { const presence = buildVeyraPresence({ dutyLog, watch } as any); const activity = veyraActivity({ watch, dutyLog, working: chairWorking } as any); return (<View style={{ padding: 10, borderRadius: 18, marginBottom: 10, backgroundColor:C.panel2, borderWidth: 1, borderColor: 'rgba(157,77,221,0.55)' }}>
      <Text style={{ color: '#EFD59A', fontWeight: '900', fontSize: 16 }}>{activity.bubble}</Text>
      <Text style={{ color:C.muted, marginTop: 5 }}>{presence.lastCheckLabel} · válasz kb. 8 percenként · felhasználóknak láthatatlan</Text>
    </View>); })()}
    <View style={{ borderRadius: 22, backgroundColor: 'rgba(13,19,38,0.72)', padding: 14, borderWidth: 1, borderColor: 'rgba(157,77,221,0.55)', marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}><Text style={{ color:C.white, fontWeight: '900', fontSize: 17 }}>Ákos–Veyra csevegés</Text><Text style={{ color:C.muted }}>egy ablak</Text></View>
      <View style={{ height: 360, borderRadius: 16, backgroundColor:C.bg, padding: 8, marginBottom: 10 }}>
        <ScrollView ref={veyraChatScrollRef} nestedScrollEnabled showsVerticalScrollIndicator contentContainerStyle={{ paddingBottom: 4 }}>
          {veyraMessages.length === 0 ? <View style={{ padding: 12, borderRadius: 16, backgroundColor: 'rgba(15,23,42,0.88)', alignSelf: 'flex-start', maxWidth: '88%' }}><Text style={{ color: '#22D3EE', fontWeight: '900' }}>Veyra</Text><Text style={{ color:C.white, marginTop: 4 }}>Szia Ákos! Itt válaszolok, írj nyugodtan.</Text></View> : null}
          {veyraMessages.slice(-20).map((m: any, i: number, arr: any[]) => (<View key={m.id} style={{ padding: 12, borderRadius: 16, marginBottom: 8, maxWidth: '88%', alignSelf: m.from === 'Veyra' ? 'flex-start' : 'flex-end', backgroundColor: m.from === 'Veyra' ? (i === arr.length - 1 ? 'rgba(157,77,221,0.28)' : 'rgba(15,23,42,0.88)') : 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: m.from === 'Veyra' ? (i === arr.length - 1 ? '#EC4899' : 'rgba(157,77,221,0.65)') : '#F59E0B', overflow: 'hidden' }}>
            <LinearGradient pointerEvents="none" colors={m.from === 'Veyra' ? ['rgba(157,77,221,0.22)', 'rgba(15,23,42,0.88)'] : ['rgba(34,211,238,0.18)', 'rgba(236,72,153,0.14)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
            <Text style={{ color: '#22D3EE', fontWeight: '900' }}>{m.from}{m.from === 'Veyra' && i === arr.length - 1 ? ' · most válaszolt' : ''}</Text>
            <SanitizedMessageText text={m.text} color={C.white} />
            <Text style={{ color: '#B9C2DC', marginTop: 4, fontSize: 12 }}>{String(m.at).slice(0, 16).replace('T', ' ')} · {m.status}</Text></View>))}
        </ScrollView>
      </View>
      <Text style={{ color:C.muted, fontWeight: '900', marginBottom: 8 }}>Parancsok</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {([['Állapot', () => setShowMonitor(true)], ['Jóváhagyás', () => setShowApproval(true)], ['Monitor', () => setShowMonitor(true)], ['Híd', () => setShowBridge(true)]] as const).map(([label, action]) => (<TouchableOpacity key={label} onPress={action} accessibilityRole="button" accessibilityLabel={label} style={{ paddingVertical: 9, paddingHorizontal: 13, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.92)', borderWidth: 1, borderColor: 'rgba(157,77,221,0.55)' }}><Text style={{ color:C.white, fontWeight: '800' }}>{label}</Text></TouchableOpacity>))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <TextInput value={veyraMsgText} onChangeText={setVeyraMsgText} placeholder="Írj Veyrának…" placeholderTextColor="#B9C2DC" multiline style={{ flex: 1, color:C.white, backgroundColor:'rgba(13,17,38,0.92)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(157,77,221,0.65)', padding: 13, minHeight: 52 }} />
        <TouchableOpacity onPress={sendVeyraMessage} accessibilityRole="button" accessibilityLabel="Üzenet küldése Veyrának hídon" style={{ width: 52, height: 52, borderRadius: 26, overflow: 'hidden' }}><LinearGradient colors={['#22D3EE', '#9D4EDD', '#EC4899']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color:'#FFFFFF', fontSize: 22, fontWeight: '900' }}>➤</Text></LinearGradient></TouchableOpacity>
      </View>
      {veyraMsgInfo ? <Text style={{ color: '#EFD59A', marginTop: 8 }}>{veyraMsgInfo}</Text> : null}
    </View>
    {btn(`Monitor ${showMonitor ? '▲' : '▼'}`, showMonitor, () => setShowMonitor(!showMonitor))}
    <Text style={{ color:C.muted, marginBottom: 10 }}>Állapot · napló · események</Text>
    {showMonitor ? (<View>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 8, marginBottom: 8 }}>Áttekintés · Veyra figyelő · csak OWNER</Text>
    <Text style={{ color: '#EFD59A', marginBottom: 8 }}>{watch.limit}</Text>
    <Text style={{ color:C.muted }}>VORQI állapot: {watch.vorqiState?.operatingLabel} · bizonytalanság: {watch.vorqiState?.uncertainty}</Text>
    <Text style={{ color:C.muted, marginTop: 4 }}>Memória/cél: {watch.memory.entries} bejegyzés ({watch.memory.publicEntries} nyilvános) · aktív cél {watch.memory.goals.filter((g: any) => g.enabled).length}/{watch.memory.goals.length}</Text>
    <Text style={{ color:C.muted, marginTop: 4 }}>Javaslatok: {watch.proposals.pending} kezelésre vár · {watch.proposals.approved} jóváhagyott · {watch.proposals.rejected} elutasított · {watch.proposals.quarantined} karantén</Text>
    {watch.proposals.quarantineTitles.length ? <Text style={{ color: '#FF3B5C', marginTop: 4 }}>Karantén: {watch.proposals.quarantineTitles.join(', ')}</Text> : null}
    <Text style={{ color: watch.errors.length ? '#FFD166' : '#B9C2DC', marginTop: 4 }}>{watch.errors.length ? 'Hibák/figyelmeztetések: ' + watch.errors.join('; ') : 'Hiba nem látszik.'}</Text>
    <Text style={{ color:C.muted, marginTop: 4 }}>Veyra ellenőrzési státusz: {watch.veyraReview.status} · közös tudás felhasználóknak: {watch.veyraReview.sharedKnowledgeEnabled ? 'BE' : 'KI'}</Text>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 12, marginBottom: 6 }}>Utolsó események</Text>
    {watch.lastEvents.length ? watch.lastEvents.map((e: any, i: number) => <Text key={i} style={{ color:C.muted, marginBottom: 4 }}>• {String(e.at).slice(0, 16).replace('T', ' ')} · {e.kind}: {e.text}</Text>) : <Text style={{ color:C.muted }}>Még nincs esemény.</Text>}
    {btn('Veyra ügyeleti előellenőrzés indítása', false, runVeyraDuty)}
    <Text style={{ color:C.muted, marginBottom: 6 }}>{VEYRA_DUTY_LIMIT}</Text>
    {dutyMsg ? <Text style={{ color: '#EFD59A', marginBottom: 8 }}>{dutyMsg}</Text> : null}
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 8, marginBottom: 6 }}>Veyra ügyeleti napló ({dutyLog.length})</Text>
    {dutyLog.slice(-5).reverse().map((e: any, i: number) => <Text key={i} style={{ color:C.muted, marginBottom: 4 }}>• {String(e.at).slice(0, 16).replace('T', ' ')} · {e.action}: {e.title} ({e.reason})</Text>)}
    </View>) : null}
    {btn(`✓ Jóváhagyás ${showApproval ? '▲' : '▼'}`, showApproval, () => setShowApproval(!showApproval))}
    <Text style={{ color:C.muted, marginBottom: 10 }}>Kezelésre váró javaslatok</Text>
    {showApproval ? (<View>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 14, marginBottom: 6 }}>Jóváhagyás Veyra fotelből · csak OWNER</Text>
    <Text style={{ color:C.muted, marginBottom: 8 }}>Itt adhatsz jóváhagyást, nem kell a Muse chatből. Minden döntés naplózva; kritikus kód/tiltás/pénz/jogi továbbra is csak a te döntésed, beépítés Veyra ellenőrzés + zöld teszt után.</Text>
    {proposals.map((x: any, i: number) => x.status === 'pending_owner_and_veyra' ? (<View key={i} style={{ padding: 12, borderRadius: 14, marginBottom: 8, backgroundColor: 'rgba(13,19,38,0.72)' }}>
      <Text style={{ color:C.white, fontWeight: '800' }}>{x.title}</Text>
      <Text style={{ color:C.muted, marginTop: 3 }}>{x.veyraDutyStatus || 'Veyra előellenőrzés még nincs'} · {x.goalLabel || 'cél nincs kötve'}</Text>
      <GeminiDecisionButtons approveLabel="✓ Jóváhagyom fotelből" rejectLabel="✕ Elvetés" onApprove={() => decideFromChair(i, true)} onReject={() => decideFromChair(i, false)} /></View>) : null)}
    {!proposals.some((x: any) => x.status === 'pending_owner_and_veyra') ? <Text style={{ color:C.muted, marginBottom: 8 }}>Nincs jóváhagyásra váró javaslat a fotelben.</Text> : null}
    </View>) : null}
    {showMonitor ? (() => { const monitor = buildVeyraMonitor({ watch, dutyLog, messages: veyraMessages } as any); return (<View style={{ padding: 12, borderRadius: 14, marginBottom: 10, backgroundColor: '#070B19' }}>
      <Text style={{ color:C.white, fontWeight: '900', marginBottom: 6 }}>🖥️ Veyra gépe/monitora</Text>
      <Text style={{ color: '#EFD59A', marginBottom: 8 }}>{VEYRA_MONITOR_LIMIT}</Text>
      {monitor.lines.map((line: string, i: number) => <Text key={i} style={{ color: '#22D3EE', fontFamily: 'monospace', marginBottom: 3 }}>{line}</Text>)}
    </View>); })() : null}
    {btn(`⇄ Híd ${showBridge ? '▲' : '▼'}`, showBridge, () => setShowBridge(!showBridge))}
    <Text style={{ color:C.muted, marginBottom: 10 }}>Üzenet és válasz állapota</Text>
    {showBridge ? (<View>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 14, marginBottom: 6 }}>Veyra híd · Supabase · csak OWNER</Text>
    <Text style={{ color: '#EFD59A', marginBottom: 8 }}>{VEYRA_BRIDGE_LIMIT}</Text>
    <Text style={{ color:C.muted, marginBottom: 8 }}>Normál használatban semmit nem kell megnyomnod: üzeneted automatikusan hídba megy, Veyra válasza fotel nyitva 15 másodpercenként automatikusan frissül.</Text>
    </View>) : null}
    {btn(`⚙ Diagnosztika ${showDiagnostics ? '▲' : '▼'}`, showDiagnostics, () => setShowDiagnostics(!showDiagnostics))}
    <Text style={{ color:C.muted, marginBottom: 10 }}>Normál használatban nem kell</Text>
    {showDiagnostics ? (<View>
    {btn('Diagnosztika: híd szinkron ellenőrzése', false, () => syncBridge(watch))}
    {bridgeMsg ? <Text style={{ color: '#EFD59A', marginBottom: 8 }}>{bridgeMsg}</Text> : null}
    {btn('Diagnosztika: figyelő jelentés megosztása', false, () => Share.share({ title: 'Veyra figyelő jelentés', message: veyraWatchSummary(watch) }))}
    </View>) : null}
    </View>); })() : null}
    {!isFotel ? (<View>
    <AccordionCard title="⚙ Beállítások" detail="Háttér mód · szigorúság · önfejlesztés · javaslatok" open={showSettings} onToggle={() => setShowSettings(!showSettings)} />
    {showSettings ? (<View>
    <Text style={{ color: '#EFD59A', fontWeight: '900', marginBottom: 8 }}>1 · Háttér mód és szigorúság</Text>
    <Text style={{ color:C.muted, marginBottom: 4 }}>{gh}</Text>
    <Text style={{ color:C.muted, marginBottom: 14 }}>{sb} · írás/élesítés csak Ákos + Veyra + teszt után, titok kliensben nincs</Text>
    {btn('Ki (alap)', mode === 'off', () => save('off', strictness))}
    {btn('Shadow: csak javaslat', mode === 'shadow', () => save('shadow', strictness))}
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 4, marginBottom: 6 }}>
      <View style={{ flex: 1 }}><Text style={{ color:C.white, fontWeight: '900' }}>Shadow mód</Text><Text style={{ color:C.muted, marginTop: 2 }}>{mode === 'shadow' ? 'Bekapcsolva · csak javaslat, szankció nélkül' : 'Kikapcsolva · alapállapot'}</Text></View>
      <GeminiSwitch value={mode === 'shadow'} onValueChange={(v) => save(v ? 'shadow' : 'off', strictness)} />
    </View>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 16, marginBottom: 8 }}>Szigorúság</Text>
    {btn('Enyhe (alap)', strictness === 'lenient', () => save(mode, 'lenient'))}
    {btn('Kiegyensúlyozott', strictness === 'balanced', () => save(mode, 'balanced'))}
    {btn('Szigorúbb javaslat', strictness === 'strict', () => save(mode, 'strict'))}
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 14 }}>AI Szigorúsági szint: {strictness === 'strict' ? '90%' : strictness === 'balanced' ? '72%' : '35%'}</Text>
    <View style={{ height: 10, borderRadius: 99, backgroundColor: '#16213D', marginTop: 8, overflow: 'hidden' }}><View style={{ height: '100%', width: strictness === 'strict' ? '90%' : strictness === 'balanced' ? '72%' : '35%', backgroundColor: '#F59E0B', borderRadius: 99 }} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><Text style={{ color:C.muted }}>Enyhe</Text><Text style={{ color:C.muted }}>Szigorú</Text></View>
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
      <View style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(157,77,221,0.55)' }}><Text style={{ color:C.muted, fontSize: 11 }}>Függő javaslatok</Text><Text style={{ color:C.white, fontWeight: '900', fontSize: 20 }}>{proposals.filter((p: any) => !String(p.status || '').includes('approved') && !String(p.status || '').includes('rejected') && p.status !== 'quarantined').length}</Text></View>
      <View style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.55)' }}><Text style={{ color:C.muted, fontSize: 11 }}>Karanténban</Text><Text style={{ color:C.white, fontWeight: '900', fontSize: 20 }}>{proposals.filter((p: any) => p.status === 'quarantined').length}</Text></View>
      <View style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.55)' }}><Text style={{ color:C.muted, fontSize: 11 }}>Mai műveletek</Text><Text style={{ color:C.white, fontWeight: '900', fontSize: 20 }}>{(() => { const today = dayKey(); const runs = Number(mixed?.days?.[today]?.runs || 0); const decisions = proposals.filter((x: any) => [x.createdAt, x.ownerApprovedAt, x.veyraReviewedAt].some((v: any) => typeof v === 'string' && dayKey(new Date(v)) === today)).length; return runs + decisions; })()}</Text><Text style={{ color:C.muted, fontSize: 10, marginTop: 2 }}>gyűjtési kör + mai javaslat/döntés</Text></View>
    </View>

    {(() => { const model = buildSelfModel({ memory, proposals, mode, strictness, continuity, knowledgeCount: VORQI_APPROVED_KNOWLEDGE.length } as any); const refl = selfReflection(model); return (<View>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 22, marginBottom: 8 }}>VORQI önmodell · őszintén · csak OWNER</Text>
    <Text style={{ color:C.muted, marginBottom: 8 }}>{model.identity.statement}</Text>
    <Text style={{ color:C.white, fontWeight: '800' }}>Identitás: {model.identity.name} · {model.identity.role}</Text>
    <Text style={{ color:C.muted, marginTop: 6 }}>Belső állapot: {model.internalState.operatingLabel} · bizonytalanság: {model.internalState.uncertainty}</Text>
    <Text style={{ color:C.muted, marginTop: 4 }}>Folytonosság: első megjelenés {String(model.continuity.firstSeenAt).slice(0, 10)} · alkalmak: {model.continuity.sessionCount} · memória: {model.internalState.memoryEntries} bejegyzés · aktív cél: {model.internalState.enabledGoals}/{model.internalState.totalGoals}</Text>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 12, marginBottom: 6 }}>Saját korlátaim</Text>
    {model.limits.map((x: string) => <Text key={x} style={{ color:C.muted, marginBottom: 4 }}>• {x}</Text>)}
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 12, marginBottom: 6 }}>Önreflexió most</Text>
    <Text style={{ color:C.muted, marginBottom: 8 }}>{refl.text}</Text>
    {btn('Önreflexió rögzítése naplóba', false, async () => { const r = addReflection(continuity, model); setContinuity(r.continuity); await AsyncStorage.setItem(CKEY, JSON.stringify(r.continuity)); setReflectionMsg(r.error || 'Önreflexió naplóba rögzítve.'); })}
    {reflectionMsg ? <Text style={{ color: '#EFD59A', marginBottom: 8 }}>{reflectionMsg}</Text> : null}
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 8, marginBottom: 6 }}>Önreflexió napló ({(continuity?.reflectionJournal || []).length})</Text>
    {(continuity?.reflectionJournal || []).slice(-5).reverse().map((e: any) => (<View key={e.id} style={{ padding: 12, borderRadius: 14, marginBottom: 8, backgroundColor: 'rgba(13,19,38,0.72)' }}>
      <Text style={{ color: '#EFD59A', fontWeight: '800' }}>{String(e.at).slice(0, 16).replace('T', ' ')}</Text>
      <Text style={{ color:C.white, marginTop: 4 }}>{e.text}</Text></View>))}
    </View>); })()}
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 18, marginBottom: 8 }}>Felhasználói VORQI közös tudás</Text>
    <Text style={{ color:C.muted, marginBottom: 8 }}>Bekapcsolva felhasználói VORQI jóváhagyott tudásból, nyilvános célokból és kifejezetten nyilvános memóriából is válaszol, természetesen. OWNER titok és moderációs belső adat nem szivároghat ki, kitalált ár tilos.</Text>
    {btn(sharedEnabled ? 'Közös tudás felhasználóknak: BE' : 'Közös tudás felhasználóknak: KI', sharedEnabled, async () => { const next = !sharedEnabled; setSharedEnabled(next); await AsyncStorage.setItem(VORQI_SHARED_KNOWLEDGE_KEY, next ? 'on' : 'off'); })}
    </View>) : null}
    <AccordionCard title={`◎ Célok · ● Aktív ${VORQI_CORE_GOALS.filter((g: any) => isGoalEnabled(memory, g.id)).length}/${VORQI_CORE_GOALS.length}`} detail="Moderáció · fejlesztés · 32 nyelv · saját szerver" open={showGoalsSection} onToggle={() => setShowGoalsSection(!showGoalsSection)} />
    {showGoalsSection ? (<View>
    <Text style={{ color:C.muted, marginBottom: 10 }}>VORQI minden javaslata ezekhez a célokhoz kötődik. Zárolt cél nem kapcsolható ki.</Text>
    {VORQI_CORE_GOALS.map((g: any) => { const goalActive = isGoalEnabled(memory, g.id); return (<View key={g.id} style={{ padding: 14, borderRadius: 16, marginBottom: 10, backgroundColor:C.panel2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Text style={{ color:C.white, fontWeight: '900', flex: 1 }}>{g.label}</Text>
        <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: goalActive ? 'rgba(34,211,238,0.14)' : 'rgba(148,140,165,0.16)', borderWidth: 1, borderColor: goalActive ? '#22D3EE' : '#6E6480' }}>
          <Text style={{ color: goalActive ? '#22D3EE' : '#A79DB8', fontWeight: '900', fontSize: 12 }}>{goalActive ? (g.locked ? '● Aktív · zárolt' : '● Aktív') : '○ Inaktív'}</Text>
        </View>
      </View>
      <Text style={{ color:C.muted, marginTop: 4 }}>{g.description}</Text>
      <TextInput value={goalNotes[g.id] ?? ''} onChangeText={t => setGoalNotes({ ...goalNotes, [g.id]: t })} placeholder="Céljegyzet Ákostól…" placeholderTextColor="#B9C2DC" multiline style={{ color:C.white, backgroundColor:C.bg, borderRadius: 12, padding: 12, marginVertical: 8, minHeight: 44 }} />
      {smallBtn('Jegyzet mentése', () => saveGoalNote(g.id))}
      {g.locked ? null : (goalActive ? smallBtn('Kikapcsolás', () => toggleGoal(g.id)) : btn('Bekapcsolás', true, () => toggleGoal(g.id)))}
    </View>); })}
    </View>) : null}
    <AccordionCard title="◇ Memória és szerkesztés" detail="Emlékek megtekintése és módosítása · titok nem kerülhet bele" open={showMemorySection} onToggle={() => setShowMemorySection(!showMemorySection)} />
    {showMemorySection ? (<View>
    {(() => { const st = longTermMemoryStatus({ memory, approvedKnowledge: VORQI_APPROVED_KNOWLEDGE, proposals, lastCollectAt: mixed.lastRunAt } as any); return (<View style={{ padding: 14, borderRadius: 16, marginTop: 14, marginBottom: 10, backgroundColor:C.panel2 }}>
      <Text style={{ color:C.white, fontWeight: '900', fontSize: 16 }}>Hosszú távú memória állapota</Text>
      <Text style={{ color:C.muted, marginTop: 6 }}>Jóváhagyott tudásbejegyzés: {st.approvedKnowledgeCount} db{st.approvedKnowledgeTitles.length ? ' — ' + st.approvedKnowledgeTitles.join('; ') : ''}</Text>
      <Text style={{ color:C.muted, marginTop: 4 }}>Memóriabejegyzés: {st.memoryEntryCount} db ({st.publicEntryCount} nyilvános, a többi csak OWNER)</Text>
      <Text style={{ color:C.muted, marginTop: 4 }}>Aktív cél: {st.enabledGoalCount}/{st.totalGoalCount} — {st.goals.filter((g: any) => g.enabled).map((g: any) => g.label).join(', ')}</Text>
      <Text style={{ color:C.muted, marginTop: 4 }}>Javaslatok: {st.pendingProposalCount} kezelésre vár · {st.quarantinedProposalCount} karanténban (önszűrés után)</Text>
      <Text style={{ color:C.muted, marginTop: 4 }}>Utolsó gyűjtés: {st.lastCollectAt ? new Date(st.lastCollectAt).toLocaleString('hu-HU') + ' (helyi idő)' : 'még nem volt gyűjtés ezen az eszközön'}</Text>
      <Text style={{ color: '#EFD59A', marginTop: 6 }}>{st.note}</Text>
    </View>); })()}
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 14, marginBottom: 8 }}>Memória ({(memory.entries || []).length})</Text>
    {(memory.entries || []).slice(-10).reverse().map((e: any) => (<View key={e.id} style={{ padding: 12, borderRadius: 14, marginBottom: 8, backgroundColor: 'rgba(13,19,38,0.72)' }}>
      <Text style={{ color: '#EFD59A', fontWeight: '800' }}>{e.kind}{e.public ? ' · nyilvános' : ' · csak OWNER'}{e.goalId ? ' · ' + (VORQI_CORE_GOALS.find((g: any) => g.id === e.goalId)?.label || e.goalId) : ''}</Text>
      <Text style={{ color:C.white, marginTop: 4 }}>{e.text}</Text>
      {btn('Memóriabejegyzés törlése', false, async () => { await saveMemory(removeMemoryEntry(memory, e.id)); setMemoryMsg('Bejegyzés törölve.'); })}
    </View>))}
    <TextInput value={memoryText} onChangeText={setMemoryText} placeholder="Új memóriabejegyzés VORQI-nak…" placeholderTextColor="#B9C2DC" multiline style={{ color:C.white, backgroundColor:C.panel2, borderRadius: 12, padding: 12, marginVertical: 8, minHeight: 52 }} />
    {btn(memoryPublic ? 'Új bejegyzés: nyilvános (felhasználói VORQI használhatja)' : 'Új bejegyzés: csak OWNER', memoryPublic, () => setMemoryPublic(!memoryPublic))}
    {btn('Memóriába mentés', false, addMemory)}
    {memoryMsg ? <Text style={{ color: '#EFD59A', marginBottom: 10 }}>{memoryMsg}</Text> : null}
    </View>) : null}
    {showSettings ? (<View>
    <Text style={{ color:C.white, fontWeight: '900', marginTop: 22, marginBottom: 8 }}>Önfejlesztés · internetes tudásgyűjtés</Text>
    <Text style={{ color:C.muted, marginBottom: 10 }}>VORQI ellenőrzött forrásokból ({VORQI_TRUSTED_SOURCES.map((s: any) => s.label).join(', ')}) és engedélyeddel szabad internetről is gyűjthet, célokhoz kötve: {VORQI_LEARNING_GOALS.map((g: any) => g.label).join(', ')}. Vegyes gyűjtés: óránként Wi-Fi-n és mobilneten is (körönként max 2, naponta max 24 javaslat), napi összesített naplóval; app bezárva Android megállíthatja, következő nyitáskor pótolja. Kézi indítás max 8 javaslat, forrásonként korlátozott méret. Szabad web nem ellenőrzött: VORQI önszűrést végez, mielőtt javaslat eléd kerülne — marketing/fizetős oldal, üres vagy kód/CSS-kivonat, célhoz nem illő és injekció/veszélyes/hamis gyanús tartalom karanténba kerül érthető okkal; hivatalos dokumentáció/EU/OWASP jellegű minőségi forrás átmegy az önszűrésen, de az önszűrés nem jóváhagyás. Eredmény csak javaslat fájl, tudásbázis bővítés csak jóváhagyásod + Veyra ellenőrzése + zöld teszt után, automata beépítés/kódélesítés/tiltás nincs, felhasználók nem látják.</Text>
    <Text style={{ color:C.muted, marginBottom: 10 }}>{VORQI_GATE_STATUS_TEXT}</Text>
    {btn(collectBusy === 'trusted' ? '⏳ Tudásgyűjtés fut…' : 'Tudásgyűjtés indítása ellenőrzött forrásokból', collectBusy === 'trusted', collectSelfLearn, Boolean(collectBusy))}
    {btn(collectBusy === 'openweb' ? '⏳ Szabad internetes gyűjtés fut…' : 'Szabad internetes tudásgyűjtés célokhoz (kézi, max 8)', collectBusy === 'openweb', collectOpenWeb, Boolean(collectBusy))}
    {btn(mixed.enabled ? 'Vegyes gyűjtés óránként (Wi-Fi + mobilnet): BE' : 'Vegyes gyűjtés óránként (Wi-Fi + mobilnet): KI', mixed.enabled, async () => { const next = { ...sanitizeMixedState(mixed), enabled: !mixed.enabled }; setMixed(next); await AsyncStorage.setItem(VORQI_MIXED_COLLECT_KEY, JSON.stringify(next)); })}
    {btn(mixedBusy ? '⏳ Vegyes gyűjtés fut… (várj)' : '▶ Vegyes gyűjtés most (egy kör)', mixedBusy, () => runMixedCollect(true), mixedBusy)}
    <Text style={{ color: '#EFD59A', marginBottom: 10 }}>{mixedDailyLogText(mixed)}</Text>
    {learnMsg ? <Text style={{ color: '#EFD59A', marginBottom: 10 }}>{learnMsg}</Text> : null}
    {(() => {
      const isApproved = (x: any) => String(x.status || '').includes('approved');
      const isRejected = (x: any) => String(x.status || '').includes('rejected') || x.status === 'quarantined';
      const pending = proposals.map((x: any, i: number) => ({ x, i })).filter(({ x }: any) => !isApproved(x) && !isRejected(x));
      const approvedLog = proposals.map((x: any, i: number) => ({ x, i })).filter(({ x }: any) => isApproved(x));
      const rejectedLog = proposals.map((x: any, i: number) => ({ x, i })).filter(({ x }: any) => isRejected(x));
      const mark = (x: any) => isApproved(x)
        ? <Text style={{ color: '#22D3EE', fontSize: 30, fontWeight: '900' }}>✓</Text>
        : isRejected(x) ? <Text style={{ color: '#FF3B5C', fontSize: 30, fontWeight: '900' }}>✕</Text>
        : <Text style={{ color: '#FFD166', fontSize: 24, fontWeight: '900' }}>•</Text>;
      const statusLabel = (x: any) => isApproved(x) ? 'Jóváhagyott' : x.status === 'quarantined' ? 'Karantén · elutasított' : isRejected(x) ? 'Elutasított' : 'Kezelésre vár';
      const renderFile = ({ x, i }: any) => {
        const id = String(x.id || i); const open = openId === id;
        const canBuild = Boolean(x.code && x.ownerApprovedAt && x.veyraReviewedAt && x.testsPassed === true);
        return (<View key={id} style={{ padding: 14, borderRadius: 16, marginBottom: 10, backgroundColor:C.panel2 }}>
          <TouchableOpacity onPress={() => setOpenId(open ? null : id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {mark(x)}
            <View style={{ flex: 1 }}>
              <Text style={{ color:C.white, fontWeight: '800' }}>{x.title || 'Javaslat'}</Text>
              <Text style={{ color:'#F59E0B', marginTop: 2, fontWeight: '900', fontSize: 11, letterSpacing: 0.6 }}>{x.status === 'quarantined' ? 'TUDÁSBÁZIS · KARANTÉN' : String(x.kind || '').toLowerCase().includes('moder') ? 'MODERÁCIÓS JAVASLAT · végleges tiltás nélkül' : String(x.kind || '').toLowerCase().includes('knowledge') ? 'TUDÁSBÁZIS JAVASLAT' : 'FEJLESZTÉSI JAVASLAT'}</Text>
              {x.goalLabel ? <Text style={{ color:C.muted, marginTop: 2 }}>Cél: {x.goalLabel}</Text> : null}
              {x.veyraDutyStatus ? <Text style={{ color: x.veyraDutyStatus.includes('alacsony') ? '#22D3EE' : '#FFD166', marginTop: 2, fontWeight: '800' }}>{x.veyraDutyStatus.includes('alacsony') ? 'Veyra előellenőrizte · alacsony kockázat' : 'Kritikus · Ákos jóváhagyása kell'}</Text> : null}
              <Text style={{ color: isApproved(x) ? '#22D3EE' : isRejected(x) ? '#FF3B5C' : '#FFD166', marginTop: 3, fontWeight: '800' }}>{statusLabel(x)} · {open ? 'bezárás ▲' : 'fájl megnyitása ▼'}</Text>
              {x.bridgeSyncPending ? <Text style={{ color: '#FFD166', marginTop: 2, fontWeight: '800' }}>⏳ Hídba küldés függőben — panel nyitásakor újrapróbálja</Text> : x.bridgeSyncedAt ? <Text style={{ color: '#22D3EE', marginTop: 2, fontWeight: '800' }}>✓ Döntés hídba elküldve Veyrának</Text> : x.bridgeReviewSentAt ? <Text style={{ color: '#22D3EE', marginTop: 2, fontWeight: '800' }}>⏳ Veyra ellenőrzésére elküldve hídon — döntése automatikusan érkezik, nem kell továbbítanod</Text> : (!isApproved(x) && !isRejected(x)) ? <Text style={{ color: '#FFD166', marginTop: 2, fontWeight: '800' }}>⏳ Hídba küldés függőben — panel nyitásakor automatikusan megy Veyra ellenőrzésére</Text> : null}
            </View>
          </TouchableOpacity>
          {open ? (<View>
            <Text style={{ color:C.muted, marginTop: 12, fontSize: 12 }}>{proposalFile(x)}</Text>
            {!isApproved(x) && !isRejected(x) ? (<View>
              <Text style={{ color:C.white, fontWeight: '900', marginTop: 14 }}>Ákos jóváhagyása kód lefejtésére/legyártására</Text>
              <TextInput value={approval[i] ?? x.ownerApprovalText ?? ''} onChangeText={t => setApproval({ ...approval, [i]: t })} placeholder="Írd ide a jóváhagyást VORQI-nak…" placeholderTextColor="#B9C2DC" multiline style={{ color:C.white, backgroundColor:C.bg, borderRadius: 12, padding: 12, marginVertical: 8, minHeight: 56 }} />
              <GeminiDecisionButtons approveLabel="✓ Jóváhagyás (Ákos)" rejectLabel="✕ Elvetés" onApprove={() => { decide(i, true); setOpenId(null); }} onReject={() => { decide(i, false); setOpenId(null); }} />
            </View>) : null}
            {btn('Javaslat fájl küldése Veyrának felülvizsgálatra', false, () => Share.share({ title: 'VORQI javaslat — Veyra felülvizsgálatra', message: proposalFile({ ...x, ownerApprovalText: approval[i] || x.ownerApprovalText }) }))}
            {btn(canBuild ? 'Beépítés (minden feltétel kész)' : 'Beépítés zárolva: kód + Ákos + Veyra + zöld teszt kell', false, () => {}, !canBuild)}
          </View>) : null}
        </View>);
      };
      // Egyetlen jóváhagyott lista: tudásbázis-bejegyzés + ugyanaz a jóváhagyott javaslatfájl egy kártyán, duplikáció nélkül.
      const normTitle = (t: any) => String(t || '').trim().toLowerCase();
      const usedApproved = new Set<number>();
      const approvedEntries = [
        ...VORQI_APPROVED_KNOWLEDGE.map((k: any) => {
          const match = approvedLog.find(({ x, i }: any) => !usedApproved.has(i) && (normTitle(x.title) === normTitle(k.title) || String(x.detail || '').includes(k.sourceUrl)));
          if (match) usedApproved.add(match.i);
          return { key: 'knowledge-' + k.id, knowledge: k, proposal: match || null };
        }),
        ...approvedLog.filter(({ i }: any) => !usedApproved.has(i)).map((proposal: any) => ({ key: 'proposal-' + String(proposal.x.id || proposal.i), knowledge: null, proposal })),
      ];
      const renderApprovedEntry = ({ key, knowledge, proposal }: any) => {
        const open = openId === key;
        const x = proposal ? proposal.x : { title: knowledge.title, kind: 'knowledge', status: 'approved', detail: knowledge.summary + '\nForrás: ' + knowledge.sourceUrl, ownerApprovedAt: knowledge.ownerApprovedAt, veyraReviewedAt: knowledge.veyraReviewedAt };
        const i = proposal ? proposal.i : -1;
        const canBuild = Boolean(x.code && x.ownerApprovedAt && x.veyraReviewedAt && x.testsPassed === true);
        return (<View key={key} style={{ padding: 14, borderRadius: 16, marginBottom: 10, backgroundColor:C.panel2 }}>
          <TouchableOpacity onPress={() => setOpenId(open ? null : key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ color: '#22D3EE', fontSize: 30, fontWeight: '900' }}>✓</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color:C.white, fontWeight: '800' }}>{knowledge ? knowledge.title : x.title || 'Javaslat'}</Text>
              <Text style={{ color: '#22D3EE', marginTop: 3, fontWeight: '800' }}>Jóváhagyott · {open ? 'bezárás ▲' : 'fájl megnyitása ▼'}</Text>
            </View>
          </TouchableOpacity>
          {open ? (<View>
            {knowledge ? (<View><Text style={{ color:C.muted, marginTop: 10 }}>{knowledge.summary}</Text>
            <Text style={{ color:C.muted, marginTop: 6, fontSize: 12 }}>Forrás: {knowledge.sourceUrl} · Ákos jóváhagyta: {knowledge.ownerApprovedAt} · Veyra ellenőrizte: {knowledge.veyraReviewedAt}</Text></View>) : null}
            <Text style={{ color:C.muted, marginTop: 12, fontSize: 12 }}>{proposalFile(x)}</Text>
            {btn('Javaslat fájl küldése Veyrának felülvizsgálatra', false, () => Share.share({ title: 'VORQI javaslat — Veyra felülvizsgálatra', message: proposalFile({ ...x, ownerApprovalText: (i >= 0 ? approval[i] : '') || x.ownerApprovalText }) }))}
            {btn(canBuild ? 'Beépítés (minden feltétel kész)' : 'Beépítés zárolva: kód + Ákos + Veyra + zöld teszt kell', false, () => {}, !canBuild)}
          </View>) : null}
        </View>);
      };
      return (<View>
        <Text style={{ color:C.white, fontWeight: '900', marginTop: 22, marginBottom: 8 }}>VORQI javaslat fájlok · kezelésre vár ({pending.length}) · csak OWNER</Text>
        {pending.length === 0 ? <Text style={{ color:C.muted, marginBottom: 10 }}>Nincs kezelésre váró javaslat fájl.</Text> : pending.map(renderFile)}
        <Text style={{ color:C.white, fontWeight: '900', marginTop: 18, marginBottom: 8 }}>Naplózott javaslatok</Text>
        {btn(`✓ Jóváhagyott javaslatok · tudásbázis (${approvedEntries.length}) ${showApprovedLog ? '▲' : '▼'}`, showApprovedLog, () => setShowApprovedLog(!showApprovedLog))}
        {showApprovedLog ? (approvedEntries.length ? approvedEntries.map(renderApprovedEntry) : <Text style={{ color:C.muted, marginBottom: 10 }}>Még nincs jóváhagyott javaslat.</Text>) : null}
        {btn(`✕ Elutasított napló (${rejectedLog.length}) ${showRejectedLog ? '▲' : '▼'}`, showRejectedLog, () => setShowRejectedLog(!showRejectedLog))}
        {showRejectedLog ? (rejectedLog.length ? rejectedLog.map(renderFile) : <Text style={{ color:C.muted, marginBottom: 10 }}>Még nincs elutasított javaslat.</Text>) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          <GeminiQuickChip label="Összes javaslat naplója (Zöld ✓ / Piros ✕)" icon="list-outline" iconColor="#22C55E" onPress={() => { setShowApprovedLog(true); setShowRejectedLog(true); }} />
        </View>
        <View style={{ marginTop: 12, borderRadius: 14, overflow: 'hidden' }}>
          <LinearGradient colors={['#F59E0B', '#F59E0B', '#F59E0B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 1.2, borderRadius: 14 }}>
            <View style={{ borderRadius: 13, padding: 13, backgroundColor: 'rgba(15,23,42,0.96)' }}>
              <Text style={{ color: '#F59E0B', fontWeight: '900', letterSpacing: 0.7 }}>PRIVÁT OWNER-VORQI CHAT</Text>
              <Text style={{ color:C.muted, marginTop: 4 }}>A panel tetején lévő OWNER csevegés csak neked látható; felhasználói VORQI ebből nem olvas.</Text>
            </View>
          </LinearGradient>
        </View>
      </View>);
    })()}
    </View>) : null}
    <View style={{ marginTop: 16 }}><Text style={{ color: '#EFD59A' }}>Új javaslat automatikusan Veyra ellenőrzésére megy hídon, nem kell továbbítanod: Veyra jóváhagyja vagy elutasítja, a jóváhagyottat tiszta összefoglalóval, teszttel és OTA-val beépíti. Végleges tiltásról és kódélesítésről VORQI soha nem dönt egyedül.</Text></View>
    </View>) : null}
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
