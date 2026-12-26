import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, Share, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import { ACTION_LABELS, auditDocumentText, formatAuditTime, type AuditEntry } from './lib/auditLog';

export default function ModerationLog() {
  const [loading,setLoading]=useState(true);
  const [role,setRole]=useState('');
  const [name,setName]=useState('');
  const [entries,setEntries]=useState<AuditEntry[]>([]);
  const [query,setQuery]=useState('');
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [actor,setActor]=useState('all');

  const load=useCallback(async()=>{
    setLoading(true);
    try{
      const {data:auth}=await supabase.auth.getSession();
      const uid=auth.session?.user?.id;
      if(!uid){router.replace('/login');return;}
      const {data:profile,error:profileError}=await supabase.from('profiles').select('role,username,display_name').eq('id',uid).maybeSingle();
      if(profileError)throw profileError;
      const currentRole=profile?.role||'member';
      setRole(currentRole);
      setName(profile?.display_name||profile?.username||'Jogosult felhasználó');
      if(currentRole!=='owner'&&currentRole!=='moderator'){setEntries([]);return;}
      const {data,error}=await supabase.rpc('get_privileged_audit_log',{
        p_from:from?new Date(`${from}T00:00:00`).toISOString():null,
        p_to:to?new Date(`${to}T23:59:59`).toISOString():null,
        p_actor:actor==='all'?null:actor,
      });
      if(error)throw error;
      setEntries((data||[]) as AuditEntry[]);
    }catch(e){
      Alert.alert('Jogosultsági napló',e instanceof Error?e.message:'A napló betöltése nem sikerült. Backend aktiválás szükséges lehet.');
    }finally{setLoading(false);}
  },[from,to,actor]);

  useEffect(()=>{void load();},[load]);
  const actors=useMemo(()=>Array.from(new Map(entries.filter(e=>e.actor_id).map(e=>[e.actor_id as string,e.actor_username||e.actor_id as string])).entries()),[entries]);
  const visible=useMemo(()=>{
    const q=query.trim().toLocaleLowerCase('hu');
    if(!q)return entries;
    return entries.filter(e=>JSON.stringify(e).toLocaleLowerCase('hu').includes(q)||(ACTION_LABELS[e.action]||'').toLocaleLowerCase('hu').includes(q));
  },[entries,query]);

  const exportDocument=async()=>{
    try{await Share.share({title:'VORQYNE jogosultsági napló',message:auditDocumentText(visible,name)});}
    catch{Alert.alert('Exportálás','A dokumentum megosztása nem sikerült.');}
  };

  return <SafeAreaView style={{flex:1,backgroundColor:'#05040D'}}>
    <ScrollView contentContainerStyle={{padding:18,paddingBottom:110}} keyboardShouldPersistTaps="handled">
      <View style={{flexDirection:'row',alignItems:'center',gap:10,marginBottom:16}}>
        <TouchableOpacity onPress={()=>router.back()} accessibilityLabel="Vissza" style={{padding:6}}><Ionicons name="chevron-back" size={28} color="white"/></TouchableOpacity>
        <View style={{flex:1}}>
          <Text style={{color:'white',fontSize:24,fontWeight:'900'}}>Jogosultsági napló</Text>
          <Text style={{color:'#B9AEC8',fontSize:12,marginTop:3}}>{role==='owner'?'OWNER · minden jogosult tevékenysége':role==='moderator'?'Moderator · saját tevékenységeid':'Csak jogosultaknak'} · másodpercre pontos</Text>
        </View>
        <TouchableOpacity onPress={exportDocument} accessibilityLabel="Naplódokumentum exportálása" style={{backgroundColor:'#7C3AED',borderRadius:14,padding:11}}><Ionicons name="share-outline" size={22} color="white"/></TouchableOpacity>
      </View>

      <TextInput value={query} onChangeText={setQuery} placeholder="Keresés személy, művelet, ok vagy tartalom alapján" placeholderTextColor="#8E82A3" style={{backgroundColor:'#151126',color:'white',borderRadius:14,padding:14,marginBottom:10}}/>
      <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
        <TextInput value={from} onChangeText={setFrom} placeholder="Dátumtól: ÉÉÉÉ-HH-NN" placeholderTextColor="#8E82A3" style={{flex:1,backgroundColor:'#151126',color:'white',borderRadius:14,padding:13}}/>
        <TextInput value={to} onChangeText={setTo} placeholder="Dátumig: ÉÉÉÉ-HH-NN" placeholderTextColor="#8E82A3" style={{flex:1,backgroundColor:'#151126',color:'white',borderRadius:14,padding:13}}/>
      </View>
      {role==='owner'&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingBottom:12}}>
        {[['all','Minden jogosult'],...actors].map(([id,label])=><TouchableOpacity key={id} onPress={()=>setActor(id)} style={{backgroundColor:actor===id?'#B527D7':'#1B1530',borderRadius:999,paddingHorizontal:14,paddingVertical:9}}><Text style={{color:'white',fontWeight:'800',fontSize:12}}>{label}</Text></TouchableOpacity>)}
      </ScrollView>}
      <TouchableOpacity onPress={load} style={{backgroundColor:'#241A42',borderRadius:14,padding:13,alignItems:'center',marginBottom:16}}><Text style={{color:'white',fontWeight:'900'}}>Szűrés és frissítés</Text></TouchableOpacity>

      {loading?<ActivityIndicator color="#E82DBB" size="large"/>:role!=='owner'&&role!=='moderator'?
        <View style={{backgroundColor:'#151126',borderRadius:18,padding:20}}><Ionicons name="lock-closed" size={30} color="#FB7185"/><Text style={{color:'white',fontWeight:'900',fontSize:16,marginTop:10}}>Nincs jogosultsági naplóhoz hozzáférésed</Text></View>:
        visible.length===0?<Text style={{color:'#B9AEC8',textAlign:'center',marginTop:30}}>Nincs bejegyzés a megadott szűrésre.</Text>:
        visible.map(e=><View key={e.id} style={{backgroundColor:'#120E24',borderRadius:18,padding:16,marginBottom:12}}>
          <Text style={{color:'#FF7AD9',fontSize:12,fontWeight:'900'}}>{formatAuditTime(e.created_at)}</Text>
          <Text style={{color:'white',fontSize:17,fontWeight:'900',marginTop:5}}>{ACTION_LABELS[e.action]||e.action}</Text>
          <Text style={{color:'#D8CFE8',lineHeight:21,marginTop:8}}>Ki: {e.actor_username||e.actor_id||'ismeretlen'} · Jogosultság: {(e.actor_role||'ismeretlen').toUpperCase()}{'\n'}Kivel/mivel: {e.target_username||e.target_user_id||e.entity_id||'—'}{e.entity_type?` (${e.entity_type})`:''}{'\n'}Miért: {e.reason||'—'}{e.duration_hours!=null?`\nIdőtartam: ${e.duration_hours} óra${e.banned_until?` · Lejárat: ${formatAuditTime(e.banned_until)}`:''}`:''}{'\n'}Előző: {e.old_value==null?'—':JSON.stringify(e.old_value)} · Új: {e.new_value==null?'—':JSON.stringify(e.new_value)}{'\n'}Eredmény: {e.result||'sikeres'}</Text>
          <Text selectable style={{color:'#776C8F',fontSize:10,marginTop:9}}>Naplóazonosító: {e.id}</Text>
        </View>)}
    </ScrollView>
  </SafeAreaView>;
}
