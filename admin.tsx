import React,{useEffect,useState} from 'react';
import {SafeAreaView,View,Text,TouchableOpacity,ActivityIndicator,Alert} from 'react-native';
import {router} from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {C} from '@/lib/theme';
import {Screen,H,GlassCard} from '@/components/PremiumUI';
import {supabase} from './supabase';
export default function Admin(){
 const [loading,setLoading]=useState(true);const [isOwner,setIsOwner]=useState(false);const [metrics,setMetrics]=useState({users:0,posts:0,lives:0});
 useEffect(()=>{let alive=true;(async()=>{try{const {data:auth}=await supabase.auth.getSession();const uid=auth.session?.user?.id;if(!uid){router.replace('/login');return;}const {data:p,error}=await supabase.from('profiles').select('role').eq('id',uid).maybeSingle();if(error)throw error;if(!alive)return;const owner=p?.role==='owner';setIsOwner(owner);if(owner){const [users,posts,lives]=await Promise.all([supabase.from('profiles').select('id',{count:'exact',head:true}),supabase.from('posts').select('id',{count:'exact',head:true}),supabase.from('live_sessions').select('id',{count:'exact',head:true})]);if(alive)setMetrics({users:users.count??0,posts:posts.count??0,lives:lives.count??0});}}catch(e){if(alive)Alert.alert('Főadmin panel',e instanceof Error?e.message:'Hiba történt.');}finally{if(alive)setLoading(false);}})();return()=>{alive=false;};},[]);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.back()} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza a profilhoz</Text></TouchableOpacity>
  <H title="VORQYNE · Főadmin" sub="Tulajdonosi vezérlőközpont és platformfelügyelet."/>
  {loading?<ActivityIndicator color={C.purple}/>:!isOwner?<GlassCard><Ionicons name="lock-closed" size={28} color="#FB7185"/><Text style={{color:C.white,fontWeight:'900',fontSize:16,marginTop:10}}>Nincs főadmin jogosultság</Text><Text style={{color:C.muted,lineHeight:20,marginTop:6}}>A tulajdonosi szerepkört kizárólag a Supabase szerveroldali adminisztrátora állíthatja be. A kliensből nem lehet saját magadat főadminná tenni.</Text></GlassCard>:<>
   <GlassCard style={{borderColor:'#D6A84F',backgroundColor:'#241D12'}}><View style={{flexDirection:'row',alignItems:'center',gap:9}}><Ionicons name="shield-checkmark" size={25} color="#FCD34D"/><Text style={{color:'#FCD34D',fontWeight:'900',letterSpacing:1}}>TULAJDONOS · FŐADMIN</Text></View><Text style={{color:C.muted,marginTop:7}}>A tulajdonosi fiók aktív.</Text></GlassCard>
   <View style={{flexDirection:'row',gap:9}}>{[['USERS',metrics.users],['BEJEGYZÉS',metrics.posts],['LIVE REKORD',metrics.lives]].map(([label,value])=><View key={String(label)} style={{flex:1,backgroundColor:C.panel,borderRadius:15,padding:12,borderWidth:1,borderColor:C.line}}><Text style={{color:C.muted,fontSize:9,fontWeight:'900'}}>{label}</Text><Text style={{color:C.white,fontSize:23,fontWeight:'900',marginTop:5}}>{value}</Text></View>)}</View>
   <GlassCard><Text style={{color:C.white,fontWeight:'900',fontSize:15}}>Tulajdonosi eszközök</Text><Text style={{color:C.muted,fontSize:12,lineHeight:19,marginTop:6}}>A felhasználókezelés, moderációs műveletek, fizetési felügyelet és auditnapló a következő admin fejlesztési körben kapcsolható be biztonságos szerveroldali jogosultságokkal.</Text></GlassCard>
  </>}
 </Screen></SafeAreaView>;
}