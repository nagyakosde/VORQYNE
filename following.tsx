import {useTr} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import React,{useCallback,useEffect,useState} from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import {SafeAreaView,Text,TouchableOpacity,ActivityIndicator,View} from 'react-native';
import {router} from 'expo-router';
import {C} from '@/lib/theme';import {Screen,H,GlassCard} from '@/components/PremiumUI';import {supabase} from './supabase';
export default function People(){ const tr=useTr();
 useAppTheme();const [rows,setRows]=useState<any[]>([]);const [loading,setLoading]=useState(true);
const load=useCallback(async()=>{setLoading(true);const {data:auth}=await supabase.auth.getUser();if(!auth.user){setRows([]);setLoading(false);return;}
const {data:rels}=await supabase.from('follows').select('following_id').eq('follower_id',auth.user.id).limit(200);
const ids=(rels??[]).map((r:any)=>r.following_id);if(!ids.length){setRows([]);setLoading(false);return;}
const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id',ids);setRows(profiles??[]);setLoading(false);},[]);
useEffect(()=>{void load();},[load]);
return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen><H title="Követések" sub="Valós követési adatok alapján"/>
{loading?<ActivityIndicator color={C.purple}/>:rows.length===0?<GlassCard><Text style={{color:C.muted}}>{tr("Még nincs megjeleníthető profil.")}</Text></GlassCard>:rows.map(p=><TouchableOpacity key={p.id} onPress={()=>router.push({pathname:'/creator-profile',params:{userId:p.id}})}><GlassCard><Text style={{color:C.white,fontWeight:'900'}}>{p.display_name||formatProfileHandle(p)}</Text><View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:4}}><Text style={{color:C.muted}}>{formatProfileHandle(p)}</Text><VerifiedBadge role={p.role} height={16}/><LevelBadge level={0} compact role={p.role}/><OwnerBadge role={p.role} height={16}/></View></GlassCard></TouchableOpacity>)}
</Screen></SafeAreaView>;}
