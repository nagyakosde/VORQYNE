import {useTr} from '@/lib/i18n/translations';
import React,{useEffect,useState} from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import {supabase} from './supabase';
import { PullRefreshScrollView } from '@/components/PullRefresh';
export default function Saved(){ const tr=useTr();
 const [rows,setRows]=useState<any[]>([]);
 useEffect(()=>{void (async()=>{const {data:auth}=await supabase.auth.getUser();if(!auth.user)return;
  const {data}=await supabase.from('post_bookmarks').select('post_id,posts(caption)').eq('user_id',auth.user.id);
  setRows(data??[]);})();},[]);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><PullRefreshScrollView contentContainerStyle={{padding:18}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <Text style={{color:C.white,fontSize:28,fontWeight:'900',marginVertical:16}}>{tr("Mentett videók")}</Text>
 <Text style={{color:C.muted,marginBottom:14}}>{tr("Ezeket csak te látod.")}</Text>
 {rows.length===0?<GlassCard style={{padding:18}}><Text style={{color:C.muted}}>{tr("Még nincs mentett videód.")}</Text></GlassCard>:
 rows.map((r,i)=><GlassCard key={i} style={{padding:16,marginBottom:10}}><Text style={{color:C.white,fontWeight:'800'}}>{r.posts?.caption||'VORQYNE-videó'}</Text></GlassCard>)}
 </PullRefreshScrollView></SafeAreaView>;
}
