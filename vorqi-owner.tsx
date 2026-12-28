// OWNER-only VORQI panel — felhasználónak nem jelenik meg.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, Share, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
const KEY = '@vorqyne/vorqi-shadow-config';
const PKEY = '@vorqyne/vorqi-proposals';
function proposalFile(x: any) {
  return ['# VORQI javaslat — OWNER fájl', '', `Cím: ${x.title || 'Javaslat'}`, `Típus: ${x.kind || 'improvement'}`, `Státusz: ${x.status || 'pending_owner_and_veyra'}`, '', '## Pontos javaslat', x.detail || '', '', '## Kód / lefejtés', x.code || '(VORQI még nem küldött kódot — beépítés tilos)', '', '## Ákos jóváhagyása', x.ownerApprovalText || '(még nincs)', x.ownerApprovedAt ? `Jóváhagyva: ${x.ownerApprovedAt}` : '', '', '## Veyra felülvizsgálata', x.veyraReviewedAt ? `Felülvizsgálva: ${x.veyraReviewedAt}` : '(még nincs — Ákos továbbítja Veyrának)', '', '## Tesztek', x.testsPassed ? 'Zöld' : '(még nincs zöld teszt)', '', 'Szabály: beépítés csak Ákos jóváhagyása + Veyra felülvizsgálata + zöld tesztek után.'].join('\n');
}
export default function VorqiOwner() {
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'off' | 'shadow'>('off');
  const [strictness, setStrictness] = useState<'lenient' | 'balanced' | 'strict'>('lenient');
  const [proposals, setProposals] = useState<any[]>([]);
  const [approval, setApproval] = useState<Record<number, string>>({});
  const [gh, setGh] = useState('GitHub: ellenőrzés…');
  const [sb, setSb] = useState('Supabase: ellenőrzés…');
  useEffect(() => { (async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) { setIsOwner(false); return; }
    const { data: p } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
    setIsOwner(p?.role === 'owner');
    setSb(p ? 'Supabase: elérhető (csak olvasás)' : 'Supabase: nincs válasz');
    try { const pr = await AsyncStorage.getItem(PKEY); if (pr) setProposals(JSON.parse(pr)); } catch {}
    try { const raw = await AsyncStorage.getItem(KEY); if (raw) { const c = JSON.parse(raw); setMode(c.mode === 'shadow' ? 'shadow' : 'off'); setStrictness(c.strictness || 'lenient'); } } catch {}
    try { const r = await fetch('https://api.github.com/repos/nagyakosde/VORQYNE/commits/feature/android-eas-updates'); const j = await r.json(); setGh('GitHub: ' + String(j.sha || '').slice(0, 7) + ' · ' + (j.commit?.message || 'elérhető')); } catch { setGh('GitHub: nem elérhető'); }
  })(); }, []);
  const save = async (m: typeof mode, s: typeof strictness) => { setMode(m); setStrictness(s);
    await AsyncStorage.setItem(KEY, JSON.stringify({ mode: m, strictness: s, shadowOnly: true, autoSanction: false, autoPermanentBan: false, autoCodeDeploy: false })); };
  const saveProposals = async (next: any[]) => { setProposals(next); await AsyncStorage.setItem(PKEY, JSON.stringify(next)); };
  const decide = (i: number, ok: boolean) => saveProposals(proposals.map((x, j) => j === i ? { ...x, status: ok ? 'owner_approved_pending_veyra' : 'rejected_by_owner', ownerApprovedAt: ok ? new Date().toISOString() : x.ownerApprovedAt, ownerApprovalText: approval[i] || x.ownerApprovalText || '' } : x));
  if (isOwner !== true) return <SafeAreaView style={{ flex: 1, backgroundColor: '#05040D' }}><Text style={{ color: '#B9AEC8', padding: 20 }}>Ez az oldal csak OWNER jogosultsággal érhető el.</Text></SafeAreaView>;
  const btn = (label: string, active: boolean, onPress: () => void, disabled = false) => (
    <TouchableOpacity key={label} disabled={disabled} onPress={onPress} style={{ padding: 14, borderRadius: 16, marginBottom: 8, opacity: disabled ? 0.35 : 1, backgroundColor: active ? '#3B0A4D' : '#120A2E' }}>
      <Text style={{ color: 'white', fontWeight: '800' }}>{label}</Text></TouchableOpacity>);
  return <SafeAreaView style={{ flex: 1, backgroundColor: '#05040D' }}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}><ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 140 }}>
    <Text style={{ color: 'white', fontSize: 26, fontWeight: '900' }}>VORQI panel · OWNER</Text>
    <Text style={{ color: '#B9AEC8', marginVertical: 12 }}>Felhasználóknak láthatatlan. VORQI javaslata írásos fájlként érkezik ide, pontos javaslattal. Más felhasználó nem látja.</Text>
    <Text style={{ color: '#8E819E', marginBottom: 4 }}>{gh}</Text>
    <Text style={{ color: '#8E819E', marginBottom: 14 }}>{sb} · írás/élesítés csak Ákos + Veyra + teszt után, titok kliensben nincs</Text>
    {btn('Ki (alap)', mode === 'off', () => save('off', strictness))}
    {btn('Shadow: csak javaslat', mode === 'shadow', () => save('shadow', strictness))}
    <Text style={{ color: 'white', fontWeight: '900', marginTop: 16, marginBottom: 8 }}>Szigorúság</Text>
    {btn('Enyhe (alap)', strictness === 'lenient', () => save(mode, 'lenient'))}
    {btn('Kiegyensúlyozott', strictness === 'balanced', () => save(mode, 'balanced'))}
    {btn('Szigorúbb javaslat', strictness === 'strict', () => save(mode, 'strict'))}
    <Text style={{ color: 'white', fontWeight: '900', marginTop: 22, marginBottom: 8 }}>VORQI javaslat fájlok · csak OWNER</Text>
    {proposals.length === 0 ? <Text style={{ color: '#8E819E' }}>Még nincs javaslat fájl. Shadow módban itt jelennek meg.</Text> : proposals.map((x: any, i: number) => {
      const canBuild = Boolean(x.code && x.ownerApprovedAt && x.veyraReviewedAt && x.testsPassed === true);
      return (<View key={i} style={{ padding: 14, borderRadius: 16, marginBottom: 12, backgroundColor: '#120A2E' }}>
        <Text style={{ color: 'white', fontWeight: '800' }}>{x.title || 'Javaslat'}</Text>
        <Text style={{ color: '#B9AEC8', marginTop: 6, fontSize: 12 }}>{proposalFile(x)}</Text>
        <Text style={{ color: 'white', fontWeight: '900', marginTop: 14 }}>Ákos jóváhagyása kód lefejtésére/legyártására</Text>
        <TextInput value={approval[i] ?? x.ownerApprovalText ?? ''} onChangeText={t => setApproval({ ...approval, [i]: t })} placeholder="Írd ide a jóváhagyást VORQI-nak…" placeholderTextColor="#8E819E" multiline style={{ color: 'white', backgroundColor: '#05040D', borderRadius: 12, padding: 12, marginVertical: 8, minHeight: 56 }} />
        {btn('Jóváhagyom', x.status === 'owner_approved_pending_veyra', () => decide(i, true))}
        {btn('Elutasítom', x.status === 'rejected_by_owner', () => decide(i, false))}
        {btn('Javaslat fájl küldése Veyrának felülvizsgálatra', false, () => Share.share({ title: 'VORQI javaslat — Veyra felülvizsgálatra', message: proposalFile({ ...x, ownerApprovalText: approval[i] || x.ownerApprovalText }) }))}
        {btn(canBuild ? 'Beépítés (minden feltétel kész)' : 'Beépítés zárolva: kód + Ákos + Veyra + zöld teszt kell', false, () => {}, !canBuild)}
      </View>);
    })}
    <View style={{ marginTop: 16 }}><Text style={{ color: '#FF8AD9' }}>Amíg VORQI nem küldi a kódot és te nem továbbítod Veyrának, VORQI nem építheti be. Végleges tiltásról és kódélesítésről soha nem dönt egyedül.</Text></View>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
