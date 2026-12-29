import {useAppTheme} from '@/lib/appTheme';
import React,{useCallback,useEffect,useState} from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import {SafeAreaView,Text,TouchableOpacity,ActivityIndicator,View} from 'react-native';
import {router} from 'expo-router';
import {C} from '@/lib/theme';import {Screen,H,GlassCard} from '@/components/PremiumUI';import {supabase} from './supabase';
export default function FollowRequests(){
 useAppTheme();const [rows,setRows]=useState<any[]>([]);const [loading,setLoading]=useState(true);const [msg,setMsg]=useState('');
const load=useCallback(async()=>{setLoading(true);const {data:auth}=await supabase.auth.getUser();if(!auth.user){setRows([]);setLoading(false);return;}
const {data,error}=await supabase.from('follow_requests').select('id,requester_id,status,created_at').eq('target_id',auth.user.id).eq('status','pending').order('created_at',{ascending:false}).limit(200);
if(error){setRows([]);setMsg('Követéskérések backendje aktiválásra vár.');setLoading(false);return;}
const ids=(data??[]).map((r:any)=>r.requester_id);const {data:profiles}=ids.length?await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id',ids):{data:[]};
const byId=new Map((profiles??[]).map((p:any)=>[p.id,p]));setRows((data??[]).map((r:any)=>({...r,profile:byId.get(r.requester_id)})));setLoading(false);},[]);
useEffect(()=>{void load();},[load]);
async function act(id:string,accept:boolean){const {error}=await supabase.rpc(accept?'accept_follow_request':'decline_follow_request',{p_request_id:id});if(error){setMsg(error.message);return;}setRows(r=>r.filter(x=>x.id!==id));}
return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen><H title="Követéskérések" sub="Elfogadás vagy elutasítás"/>
{msg?<Text style={{color:C.muted,marginBottom:12}}>{msg}</Text>:null}
{loading?<ActivityIndicator color={C.purple}/>:rows.length===0?<GlassCard><Text style={{color:C.muted}}>Nincs függő követéskérés.</Text></GlassCard>:rows.map(r=><GlassCard key={r.id}><TouchableOpacity onPress={()=>router.push({pathname:'/creator-profile',params:{userId:r.requester_id}})}><Text style={{color:C.white,fontWeight:'900'}}>{r.profile?.display_name||formatProfileHandle(r.profile)}</Text><View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:4}}><Text style={{color:C.muted}}>{formatProfileHandle(r.profile)}</Text><VerifiedBadge role={r.profile?.role} height={16}/><LevelBadge level={0} compact role={r.profile?.role}/><OwnerBadge role={r.profile?.role} height={16}/></View></TouchableOpacity><View style={{flexDirection:'row',gap:10,marginTop:14}}><TouchableOpacity onPress={()=>act(r.id,true)} style={{flex:1,padding:12,borderRadius:14,backgroundColor:C.purple,alignItems:'center'}}><Text style={{color:C.white,fontWeight:'900'}}>Elfogadás</Text></TouchableOpacity><TouchableOpacity onPress={()=>act(r.id,false)} style={{flex:1,padding:12,borderRadius:14,backgroundColor:'#182633',alignItems:'center'}}><Text style={{color:C.white,fontWeight:'900'}}>Elutasítás</Text></TouchableOpacity></View></GlassCard>)}
</Screen></SafeAreaView>;}
