import React,{useEffect,useState} from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,Linking} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import {supabase} from './supabase';
import { PullRefreshScrollView } from '@/components/PullRefresh';
export default function Complaints(){
 const [rows,setRows]=useState<any[]>([]);const [loading,setLoading]=useState(true);const [errorText,setErrorText]=useState('');const [isOwner,setIsOwner]=useState<boolean|null>(null);
 useEffect(()=>{void (async()=>{const {data:auth}=await supabase.auth.getUser();if(!auth.user){setIsOwner(false);setLoading(false);return;}const {data:profile}=await supabase.from('profiles').select('role').eq('id',auth.user.id).maybeSingle();if(profile?.role!=='owner'){setIsOwner(false);setLoading(false);return;}setIsOwner(true);const {data,error}=await supabase.from('complaints').select('*').order('created_at',{ascending:false});if(error){setErrorText(error.message);setLoading(false);return;}
  const ids=[...new Set((data??[]).flatMap((r:any)=>[r.reporter_id,r.reported_user_id]).filter(Boolean))];
  const {data:profiles}=ids.length?await supabase.from('profiles').select('id,username,display_name').in('id',ids):{data:[]};
  const names=new Map((profiles??[]).map((x:any)=>[x.id,x.username?'@'+x.username:(x.display_name||'VORQYNE-tag')]));
  setRows((data??[]).map((r:any)=>({...r,reporterName:names.get(r.reporter_id)||'VORQYNE-tag',reportedName:names.get(r.reported_user_id)||'VORQYNE-tag'})));setLoading(false);})();},[]);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><PullRefreshScrollView contentContainerStyle={{padding:18}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <Text style={{color:C.white,fontSize:28,fontWeight:'900',marginVertical:16}}>Panaszok · OWNER</Text>
 {loading?<GlassCard style={{padding:18}}><Text style={{color:C.muted}}>Betöltés…</Text></GlassCard>:isOwner===false?<GlassCard style={{padding:18}}><Text style={{color:C.muted}}>Ez az oldal csak OWNER jogosultsággal érhető el.</Text></GlassCard>:errorText?<GlassCard style={{padding:18}}><Text style={{color:'#EFD69B'}}>Nem sikerült betölteni: {errorText}</Text></GlassCard>:rows.length===0?<GlassCard style={{padding:18}}><Text style={{color:C.muted}}>Nincs panaszbejelentés.</Text></GlassCard>:
 rows.map(r=><GlassCard key={r.id} style={{padding:16,marginBottom:10}}>
  <Text style={{color:C.white,fontWeight:'900'}}>{r.category}</Text>
  <Text style={{color:C.muted,marginTop:6}}>Típus: {r.content_type} · Tartalom: {r.content_id}</Text>
  <Text style={{color:C.muted}}>Bejelentő: {r.reporterName} · Jelentett: {r.reportedName}</Text>
  <Text style={{color:C.white,marginTop:8}}>{r.details}</Text>
  <Text style={{color:C.muted,marginTop:6}}>{new Date(r.created_at).toLocaleString('hu-HU')}</Text>
  {!!r.link&&<TouchableOpacity onPress={()=>Linking.openURL(r.link)}><Text style={{color:C.cyan,marginTop:8,fontWeight:'800'}}>Hivatkozás megnyitása</Text></TouchableOpacity>}
 </GlassCard>)}
 </PullRefreshScrollView></SafeAreaView>;
}
