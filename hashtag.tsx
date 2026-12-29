import React,{useEffect,useState} from 'react';
import {SafeAreaView,Text,TouchableOpacity,ActivityIndicator,TextInput} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {C} from '@/lib/theme';import {Screen,H,GlassCard} from '@/components/PremiumUI';import {supabase} from './supabase';
export default function Hashtag(){const params=useLocalSearchParams<{tag?:string;q?:string}>();const [tag,setTag]=useState(String(params.tag||params.q||''));const [rows,setRows]=useState<any[]>([]);const [loading,setLoading]=useState(false);
async function load(value=tag){const clean=value.trim().replace(/^#/,'');if(!clean){setRows([]);return;}setLoading(true);const {data}=await supabase.from('posts').select('id,caption,media_type,created_at').eq('status','published').eq('visibility','public').ilike('caption','%#'+clean+'%').order('created_at',{ascending:false}).limit(50);setRows(data??[]);setLoading(false);}
useEffect(()=>{if(tag)void load(tag);},[]);
return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen><H title="Hashtag" sub="Valós videók címke alapján"/>
<TextInput value={tag} onChangeText={setTag} onSubmitEditing={()=>void load()} placeholder="#hashtag" placeholderTextColor={C.muted} autoCapitalize="none" style={{color:C.white,backgroundColor:'#151126',borderRadius:14,padding:14,marginBottom:12}}/>
{loading?<ActivityIndicator color={C.purple}/>:rows.length===0?<GlassCard><Text style={{color:C.muted}}>Adj meg hashtaget, vagy nincs találat.</Text></GlassCard>:rows.map(p=><TouchableOpacity key={p.id} onPress={()=>router.push({pathname:'/profile-video',params:{postId:p.id}})}><GlassCard><Text style={{color:C.white,fontWeight:'800'}}>{p.caption||'VORQYNE-videó'}</Text><Text style={{color:C.muted,marginTop:4}}>{new Date(p.created_at).toLocaleString('hu-HU')}</Text></GlassCard></TouchableOpacity>)}
</Screen></SafeAreaView>;}
