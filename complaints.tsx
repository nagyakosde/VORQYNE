import React,{useEffect,useState} from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,Linking} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import {supabase} from './supabase';
export default function Complaints(){
 const [rows,setRows]=useState<any[]>([]);
 useEffect(()=>{void (async()=>{const {data}=await supabase.from('complaints').select('*').order('created_at',{ascending:false});setRows(data??[]);})();},[]);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><ScrollView contentContainerStyle={{padding:18}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <Text style={{color:'white',fontSize:28,fontWeight:'900',marginVertical:16}}>Panaszok · OWNER</Text>
 {rows.length===0?<GlassCard style={{padding:18}}><Text style={{color:C.muted}}>Nincs panaszbejelentés.</Text></GlassCard>:
 rows.map(r=><GlassCard key={r.id} style={{padding:16,marginBottom:10}}>
  <Text style={{color:'white',fontWeight:'900'}}>{r.category}</Text>
  <Text style={{color:C.muted,marginTop:6}}>Típus: {r.content_type} · Tartalom: {r.content_id}</Text>
  <Text style={{color:C.muted}}>Bejelentő: {r.reporter_id} · Jelentett: {r.reported_user_id}</Text>
  <Text style={{color:'white',marginTop:8}}>{r.details}</Text>
  <Text style={{color:C.muted,marginTop:6}}>{new Date(r.created_at).toLocaleString('hu-HU')}</Text>
  {!!r.link&&<TouchableOpacity onPress={()=>Linking.openURL(r.link)}><Text style={{color:C.cyan,marginTop:8,fontWeight:'800'}}>Hivatkozás megnyitása</Text></TouchableOpacity>}
 </GlassCard>)}
 </ScrollView></SafeAreaView>;
}
