// OWNER-only VORQI shadow kapcsoló — felhasználónak nem jelenik meg.
// Beépítéskor route: app/vorqi-owner.tsx, profilmenübe csak role==='owner' esetén.
// Alap: KI. Shadow módban sincs szankció, elrejtés, értesítés vagy élesítés.
import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
const KEY = '@vorqyne/vorqi-shadow-config';
export default function VorqiOwner() {
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'off' | 'shadow'>('off');
  const [strictness, setStrictness] = useState<'lenient' | 'balanced' | 'strict'>('lenient');
  const [proposals, setProposals] = useState<any[]>([]);
  useEffect(() => { (async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) { setIsOwner(false); return; }
    const { data: p } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
    setIsOwner(p?.role === 'owner');
    try { const pr = await AsyncStorage.getItem('@vorqyne/vorqi-proposals'); if (pr) setProposals(JSON.parse(pr)); } catch {}
    try { const raw = await AsyncStorage.getItem(KEY); if (raw) { const c = JSON.parse(raw); setMode(c.mode === 'shadow' ? 'shadow' : 'off'); setStrictness(c.strictness || 'lenient'); } } catch {}
  })(); }, []);
  const save = async (m: typeof mode, s: typeof strictness) => { setMode(m); setStrictness(s);
    await AsyncStorage.setItem(KEY, JSON.stringify({ mode: m, strictness: s, shadowOnly: true, autoSanction: false, autoPermanentBan: false, autoCodeDeploy: false })); };
  if (isOwner !== true) return <SafeAreaView style={{ flex: 1, backgroundColor: '#05040D' }}><Text style={{ color: '#B9AEC8', padding: 20 }}>Ez az oldal csak OWNER jogosultsággal érhető el.</Text></SafeAreaView>;
  const btn = (label: string, active: boolean, onPress: () => void) => (
    <TouchableOpacity key={label} onPress={onPress} style={{ padding: 14, borderRadius: 16, marginBottom: 8, backgroundColor: active ? '#3B0A4D' : '#120A2E' }}>
      <Text style={{ color: 'white', fontWeight: '800' }}>{label}</Text></TouchableOpacity>);
  return <SafeAreaView style={{ flex: 1, backgroundColor: '#05040D' }}><ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 120 }}>
    <Text style={{ color: 'white', fontSize: 26, fontWeight: '900' }}>VORQI háttér mód · OWNER</Text>
    <Text style={{ color: '#B9AEC8', marginVertical: 12 }}>Felhasználóknak láthatatlan. Shadow módban csak javaslat készül neked: nincs tiltás, elrejtés, értesítés. Appváltoztatás csak jóváhagyásod és Veyra ellenőrzése után élesedhet.</Text>
    {btn('Ki (alap)', mode === 'off', () => save('off', strictness))}
    {btn('Shadow: csak javaslat', mode === 'shadow', () => save('shadow', strictness))}
    <Text style={{ color: 'white', fontWeight: '900', marginTop: 16, marginBottom: 8 }}>Szigorúság</Text>
    {btn('Enyhe (alap)', strictness === 'lenient', () => save(mode, 'lenient'))}
    {btn('Kiegyensúlyozott', strictness === 'balanced', () => save(mode, 'balanced'))}
    {btn('Szigorúbb javaslat', strictness === 'strict', () => save(mode, 'strict'))}
    <Text style={{ color: 'white', fontWeight: '900', marginTop: 22, marginBottom: 8 }}>VORQI javaslatok · csak OWNER</Text>
    <Text style={{ color: '#B9AEC8', marginBottom: 10 }}>Itt küld VORQI fejlesztési és moderációs javaslatot neked. Más felhasználó ezt nem látja. Javaslat csak jóváhagyásod és Veyra ellenőrzése után élesedhet.</Text>
    {proposals.length === 0 ? <Text style={{ color: '#8E819E' }}>Még nincs javaslat. Shadow módban itt jelennek meg.</Text> : proposals.map((x:any,i:number)=>(<View key={i} style={{padding:14,borderRadius:16,marginBottom:8,backgroundColor:'#120A2E'}}><Text style={{color:'white',fontWeight:'800'}}>{x.title||'Javaslat'}</Text><Text style={{color:'#B9AEC8',marginTop:4}}>{x.detail||''}</Text><Text style={{color:'#FF8AD9',marginTop:6}}>{x.status||'pending_owner_and_veyra'}</Text></View>))}
    <View style={{ marginTop: 16 }}><Text style={{ color: '#FF8AD9' }}>Végleges tiltásról és kódélesítésről VORQI soha nem dönt egyedül.</Text></View>
  </ScrollView></SafeAreaView>;
}
