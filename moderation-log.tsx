import {useAppTheme} from '@/lib/appTheme';
import {C} from '@/lib/theme';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, Share, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from './supabase';
import { ACTION_LABELS, auditDocumentText, formatAuditTime, formatAuditValueChange, groupAuditByPerson, type AuditEntry } from './lib/auditLog';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';

export default function ModerationLog() {
 useAppTheme();
  const insets=useSafeAreaInsets();
  const [loading,setLoading]=useState(true);
  const [role,setRole]=useState('');
  const [entries,setEntries]=useState<AuditEntry[]>([]);
  const [query,setQuery]=useState('');
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [selectedActor,setSelectedActor]=useState<string|null>(null);

  const load=useCallback(async()=>{
    const validDate=(v:string)=>!v||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00')));
    if(!validDate(from)||!validDate(to)){Alert.alert('Naplózások','A dátumot ÉÉÉÉ-HH-NN formátumban add meg.');return;}
    setLoading(true);
    try{
      const {data:auth}=await supabase.auth.getSession();
      const uid=auth.session?.user?.id;
      if(!uid){router.replace('/login');return;}
      const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',uid).maybeSingle();
      if(profileError)throw profileError;
      const currentRole=profile?.role||'member';
      setRole(currentRole);
      if(currentRole!=='owner'){setEntries([]);return;}
      const {data,error}=await supabase.rpc('get_privileged_audit_log',{
        p_from:from?new Date(`${from}T00:00:00`).toISOString():null,
        p_to:to?new Date(`${to}T23:59:59.999`).toISOString():null,
        p_actor:null,
      });
      if(error)throw error;
      setEntries((data||[]) as AuditEntry[]);
    }catch(e){
      Alert.alert('Naplózások',e instanceof Error?e.message:'A naplók betöltése nem sikerült. Backend aktiválás szükséges lehet.');
    }finally{setLoading(false);}
  },[from,to]);

  useEffect(()=>{void load();},[load]);

  const persons=useMemo(()=>groupAuditByPerson(entries),[entries]);
  const selectedPerson=useMemo(()=>persons.find(p=>p.actorId===selectedActor)||null,[persons,selectedActor]);
  const visiblePersons=useMemo(()=>{
    const q=query.trim().toLocaleLowerCase('hu');
    if(!q)return persons;
    return persons.filter(p=>p.name.toLocaleLowerCase('hu').includes(q)||p.role.toLocaleLowerCase('hu').includes(q));
  },[persons,query]);
  const visibleEntries=useMemo(()=>{
    if(!selectedPerson)return [];
    const q=query.trim().toLocaleLowerCase('hu');
    if(!q||selectedPerson.name.toLocaleLowerCase('hu').includes(q))return selectedPerson.entries;
    return selectedPerson.entries.filter(e=>JSON.stringify(e).toLocaleLowerCase('hu').includes(q)||(ACTION_LABELS[e.action]||'').toLocaleLowerCase('hu').includes(q));
  },[selectedPerson,query]);

  const exportPerson=async()=>{
    if(!selectedPerson)return;
    try{await Share.share({title:`VORQYNE névre szóló napló – ${selectedPerson.name}`,message:auditDocumentText(visibleEntries,`${selectedPerson.name} (${selectedPerson.role})`)+(entries.length>=1000?'\n\nFIGYELEM: a backend legfeljebb 1000 bejegyzést ad vissza, az export csonkolt lehet. Szűkíts dátum szerint.':'')+(query.trim()?'\nAz export a kereséssel szűrt bejegyzéseket tartalmazza.':'')});}
    catch{Alert.alert('Exportálás','A dokumentum megosztása nem sikerült.');}
  };
  const exportAll=async()=>{
    try{await Share.share({title:'VORQYNE Naplózások – minden jogosult',message:auditDocumentText(query.trim()?entries.filter(e=>JSON.stringify(e).toLocaleLowerCase('hu').includes(query.trim().toLocaleLowerCase('hu'))):entries,query.trim()?'Minden jogosult – kereséssel szűrve':'Minden jogosult')+(entries.length>=1000?'\n\nFIGYELEM: a backend legfeljebb 1000 bejegyzést ad vissza, az export csonkolt lehet. Szűkíts dátum szerint.':'')});}
    catch{Alert.alert('Exportálás','A dokumentum megosztása nem sikerült.');}
  };

  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
    {/* KeyboardSafeView: a kereső- és dátummezők írás közben a billentyűzet
        felett maradnak (korábban semmi nem védte őket). */}
    <KeyboardSafeView>
    <PullRefreshScrollView contentContainerStyle={{padding:18,paddingTop:insets.top+12,paddingBottom:110}} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={{flexDirection:'row',alignItems:'center',gap:10,marginBottom:16}}>
        <TouchableOpacity onPress={()=>selectedPerson?setSelectedActor(null):router.back()} accessibilityLabel="Vissza" style={{padding:6}}><Ionicons name="chevron-back" size={28} color="white"/></TouchableOpacity>
        <View style={{flex:1}}>
          <Text style={{color:C.white,fontSize:24,fontWeight:'900'}}>{selectedPerson?`${selectedPerson.name} naplója`:'Naplózások'}</Text>
          <Text style={{color:C.muted,fontSize:12,marginTop:3}}>{selectedPerson?`${selectedPerson.role} · névre szóló napló · másodpercre pontos`:'OWNER · minden jogosult névre szóló naplója · másodpercre pontos'}</Text>
        </View>
        {role==='owner'&&<TouchableOpacity onPress={selectedPerson?exportPerson:exportAll} accessibilityLabel={selectedPerson?'Névre szóló napló exportálása':'Összes napló exportálása'} style={{backgroundColor:'#23272F',borderRadius:14,padding:11}}><Ionicons name="share-outline" size={22} color="white"/></TouchableOpacity>}
      </View>

      {role==='owner'&&<>{entries.length>=1000&&<Text style={{color:'#FFD166',marginBottom:10,lineHeight:19}}>A backend legfeljebb 1000 bejegyzést adott vissza, a lista/export csonkolt lehet. Szűkíts dátum szerint.</Text>}
        <TextInput value={query} onChangeText={setQuery} placeholder={selectedPerson?'Keresés művelet, ok vagy tartalom alapján':'Keresés név vagy jogosultság alapján'} placeholderTextColor="#8E82A3" style={{backgroundColor:'#111C26',color:C.white,borderRadius:14,padding:14,marginBottom:10}}/>
        <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
          <TextInput value={from} onChangeText={setFrom} placeholder="Dátumtól: ÉÉÉÉ-HH-NN" placeholderTextColor="#8E82A3" style={{flex:1,backgroundColor:'#111C26',color:C.white,borderRadius:14,padding:13}}/>
          <TextInput value={to} onChangeText={setTo} placeholder="Dátumig: ÉÉÉÉ-HH-NN" placeholderTextColor="#8E82A3" style={{flex:1,backgroundColor:'#111C26',color:C.white,borderRadius:14,padding:13}}/>
        </View>
        <TouchableOpacity onPress={load} style={{backgroundColor:'#1B2F41',borderRadius:14,padding:13,alignItems:'center',marginBottom:16}}><Text style={{color:C.white,fontWeight:'900'}}>Szűrés és frissítés</Text></TouchableOpacity>
      </>}

      {loading?<ActivityIndicator color="#F59E0B" size="large"/>:role!=='owner'?
        <View style={{backgroundColor:'#111C26',borderRadius:18,padding:20}}><Ionicons name="lock-closed" size={30} color="#FB7185"/><Text style={{color:C.white,fontWeight:'900',fontSize:16,marginTop:10}}>Naplózások csak OWNER fiókból tekinthetők meg</Text></View>:
        !selectedPerson?
        visiblePersons.length===0?<Text style={{color:C.muted,textAlign:'center',marginTop:30}}>Nincs naplóbejegyzés a megadott szűrésre.</Text>:
        visiblePersons.map(p=><TouchableOpacity key={p.actorId} onPress={()=>{setSelectedActor(p.actorId);setQuery('');}} accessibilityRole="button" accessibilityLabel={`${p.name} naplójának megnyitása`} style={{backgroundColor:'#0F1A23',borderRadius:18,padding:16,marginBottom:12,flexDirection:'row',alignItems:'center',gap:13}}>
          <View style={{width:52,height:52,borderRadius:16,backgroundColor:'#162735',alignItems:'center',justifyContent:'center'}}><Ionicons name="document-text-outline" size={27} color="#EFD59A"/></View>
          <View style={{flex:1}}>
            <Text style={{color:C.white,fontSize:17,fontWeight:'900'}}>{p.name} naplója</Text>
            <Text style={{color:C.muted,fontSize:12,marginTop:4}}>{p.role} · {p.count} bejegyzés</Text>
            <Text style={{color:'#776C8F',fontSize:11,marginTop:3}}>Utolsó tevékenység: {formatAuditTime(p.lastAt)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#CDDFEF"/>
        </TouchableOpacity>):
        visibleEntries.length===0?<Text style={{color:C.muted,textAlign:'center',marginTop:30}}>Nincs bejegyzés a megadott szűrésre.</Text>:
        visibleEntries.map(e=><View key={e.id} style={{backgroundColor:'#0F1A23',borderRadius:18,padding:16,marginBottom:12}}>
          <Text style={{color:'#F59E0B',fontSize:12,fontWeight:'900'}}>{formatAuditTime(e.created_at)}</Text>
          <Text style={{color:C.white,fontSize:17,fontWeight:'900',marginTop:5}}>{ACTION_LABELS[e.action]||e.action}</Text>
          <Text style={{color:'#CFDCE8',lineHeight:21,marginTop:8}}>Ki: {e.actor_username||e.actor_id||'ismeretlen'} · Jogosultság: {(e.actor_role||'ismeretlen').toUpperCase()}{'\n'}Kivel/mivel: {e.target_username||e.target_user_id||e.entity_id||'—'}{e.entity_type?` (${e.entity_type})`:''}{'\n'}Miért: {e.reason||'—'}{e.duration_hours!=null?`\nIdőtartam: ${e.duration_hours} óra${e.banned_until?` · Lejárat: ${formatAuditTime(e.banned_until)}`:''}`:''}{formatAuditValueChange(e)?`\n${formatAuditValueChange(e)}`:''}{'\n'}Eredmény: {e.result||'sikeres'}</Text>
          <Text selectable style={{color:'#776C8F',fontSize:10,marginTop:9}}>Naplóazonosító: {e.id}</Text>
        </View>)}
    </PullRefreshScrollView>
    </KeyboardSafeView>
  </SafeAreaView>;
}
