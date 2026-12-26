import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ActivityIndicator, Alert, Switch, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';
import { PrimaryNav } from '@/components/PrimaryNav';
import { GlassCard, H, Chip } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PullRefreshScrollView, usePullRefresh } from '@/components/PullRefresh';

type Notice = { id:string; actor_id:string|null; notification_type:'follow'|'like'|'comment'|'gift'|'system'; entity_id:string|null; message:string; read_at:string|null; created_at:string; actorName?:string };
const filters = [{label:'Összes',key:'all'},{label:'Követés',key:'follow'},{label:'Ajándék',key:'gift'},{label:'Rendszer',key:'system'}];
const iconFor = (type:string) => type==='gift'?'gift':type==='follow'?'person-add':type==='like'?'heart':type==='comment'?'chatbubble':'notifications';

export function NotificationsPanel({embedded=false}:{embedded?:boolean}={}){
 const [rows,setRows]=useState<Notice[]>([]);
 const [active,setActive]=useState('all');
 const [showSettings,setShowSettings]=useState(false);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [prefs,setPrefs]=useState<Record<string,boolean>>({like:true,comment:true,share:true,live:true});
 const [watchNames,setWatchNames]=useState('');
 const insets=useSafeAreaInsets();
 useEffect(()=>{AsyncStorage.multiGet(['@vorqyne/notify-prefs','@vorqyne/notify-live-names']).then(([a,b])=>{if(a[1])setPrefs(JSON.parse(a[1]));if(b[1])setWatchNames(b[1]);});},[]);
 async function togglePref(key:string,value:boolean){const next={...prefs,[key]:value};setPrefs(next);await AsyncStorage.setItem('@vorqyne/notify-prefs',JSON.stringify(next));}
 const unread=useMemo(()=>rows.filter(x=>!x.read_at).length,[rows]);
 const visible=useMemo(()=>rows.filter(x=>active==='all'||(active==='follow'&&x.notification_type==='follow')||(active==='gift'&&x.notification_type==='gift')||(active==='system'&&x.notification_type==='system')),[rows,active]);
 const load=useCallback(async()=>{
  setLoading(true);
  const {data:auth}=await supabase.auth.getUser();
  if(!auth.user){setRows([]);setLoading(false);return;}
  const {data,error}=await supabase.from('notifications').select('id,actor_id,notification_type,entity_id,message,read_at,created_at').eq('recipient_id',auth.user.id).order('created_at',{ascending:false}).limit(80);
  if(error){Alert.alert('Értesítések',error.message);setLoading(false);return;}
  const notices=(data??[]) as Notice[];
  const actorIds=[...new Set(notices.map(n=>n.actor_id).filter(Boolean))] as string[];
  let names=new Map<string,string>();
  if(actorIds.length){const {data:profiles}=await supabase.from('profiles').select('id,display_name,username').in('id',actorIds);(profiles??[]).forEach(p=>names.set(p.id,p.display_name||('@'+(p.username||'alkoto'))));}
  setRows(notices.map(n=>({...n,actorName:n.actor_id?names.get(n.actor_id):undefined})));
  setLoading(false);
 },[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 const {refreshing,onRefresh}=usePullRefresh(load);
 async function markOne(item:Notice){
  if(!item.read_at){const now=new Date().toISOString();const {error}=await supabase.from('notifications').update({read_at:now}).eq('id',item.id);if(error){Alert.alert('Nem sikerült',error.message);return;}setRows(prev=>prev.map(n=>n.id===item.id?{...n,read_at:now}:n));}
  if(item.notification_type==='follow'&&item.actor_id)router.push({pathname:'/creator-profile',params:{userId:item.actor_id}});
  else if((item.notification_type==='like'||item.notification_type==='comment')&&item.entity_id)router.push({pathname:'/comments',params:{postId:item.entity_id}});
  else if(item.notification_type==='gift')router.push('/creator-center');
 }
 async function markAll(){
  const {data:auth}=await supabase.auth.getUser();if(!auth.user||!unread)return;
  setBusy(true);const now=new Date().toISOString();
  const {error}=await supabase.from('notifications').update({read_at:now}).eq('recipient_id',auth.user.id).is('read_at',null);
  if(error)Alert.alert('Nem sikerült',error.message);else setRows(prev=>prev.map(n=>({...n,read_at:n.read_at||now})));
  setBusy(false);
 }
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <KeyboardSafeView><PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{flex:1}} contentContainerStyle={{flexGrow:1,paddingHorizontal:18,paddingTop:embedded?12:insets.top+12,paddingBottom:embedded?24:122}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
   {!embedded&&<View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
    <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/profile')} accessibilityRole="button" accessibilityLabel="Vissza" style={{padding:8}}><Ionicons name="chevron-back" size={25} color={C.white}/></TouchableOpacity>
    <Text style={{color:C.white,fontSize:19,fontWeight:'900'}}>Értesítések</Text>
    <TouchableOpacity onPress={markAll} disabled={!unread||busy} accessibilityRole="button" accessibilityLabel="Összes értesítés olvasottnak jelölése" accessibilityState={{disabled:!unread||busy}} style={{padding:8,opacity:unread?1:.4}}><Ionicons name="checkmark-done" size={22} color={C.cyan}/></TouchableOpacity>
   </View>}
   {showSettings?<>
   <TouchableOpacity onPress={()=>setShowSettings(false)} style={{flexDirection:'row',alignItems:'center',gap:6,marginBottom:12}} accessibilityRole="button" accessibilityLabel="Vissza az értesítésekhez"><Ionicons name="chevron-back" size={22} color={C.white}/><Text style={{color:C.white,fontSize:17,fontWeight:'900'}}>Értesítés beállításai</Text></TouchableOpacity>
   <GlassCard style={{marginBottom:14}}><Text style={{color:'white',fontWeight:'900',marginBottom:8}}>Miről kérsz értesítést?</Text>
   {[['like','Kedvelik a videómat'],['comment','Hozzászólnak'],['share','Megosztják'],['live','Kijelölt személy LIVE-ot indít']].map(([k,label])=><View key={k} style={{flexDirection:'row',alignItems:'center',paddingVertical:7}}><Text style={{color:C.muted,flex:1}}>{label}</Text><Switch value={!!prefs[k]} onValueChange={v=>togglePref(k,v)}/></View>)}
   <TextInput value={watchNames} onChangeText={async v=>{setWatchNames(v);await AsyncStorage.setItem('@vorqyne/notify-live-names',v);}} placeholder="@név, @név2 — LIVE értesítéshez" placeholderTextColor={C.muted} style={{color:'white',borderWidth:1,borderColor:C.line,borderRadius:14,padding:12,marginTop:8}}/></GlassCard>
   </>:<>
   <H title="Neked szól" sub={unread?unread+' olvasatlan értesítés':'Minden értesítésed naprakész.'}/>
   <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',marginBottom:10}}>{filters.map(f=><Chip key={f.key} label={f.label} active={active===f.key} onPress={()=>setActive(f.key)}/>)}<TouchableOpacity onPress={()=>setShowSettings(true)} accessibilityRole="button" accessibilityLabel="Értesítés beállításai" style={{flexDirection:'row',alignItems:'center',gap:5,borderWidth:1,borderColor:'#FF6B9A',borderRadius:999,paddingHorizontal:12,paddingVertical:7,marginLeft:2}}><Ionicons name="settings-outline" size={14} color="#FF6B9A"/><Text style={{color:'#FF6B9A',fontWeight:'900',fontSize:12}}>Beállítás</Text></TouchableOpacity></View>
   {loading?<ActivityIndicator color={C.purple} style={{margin:30}}/>:visible.length===0?
    <GlassCard><Ionicons name="notifications-off-outline" size={32} color={C.muted}/><Text style={{color:C.white,fontWeight:'900',marginTop:12}}>Még nincs értesítés</Text><Text style={{color:C.muted,fontSize:12,marginTop:5}}>Ha valaki követ, kedvel, hozzászól vagy ajándékot küld, itt fogod látni.</Text></GlassCard>:
    visible.map(item=><TouchableOpacity key={item.id} activeOpacity={.82} onPress={()=>void markOne(item)}>
     <GlassCard style={{flexDirection:'row',alignItems:'center',gap:12,borderColor:item.read_at?C.line:C.purple,backgroundColor:item.read_at?C.panel:'#211633'}}>
      <View style={{width:44,height:44,borderRadius:15,backgroundColor:'#A855F733',alignItems:'center',justifyContent:'center'}}><Ionicons name={iconFor(item.notification_type) as any} size={21} color={item.notification_type==='gift'?C.gold:C.purple}/></View>
      <View style={{flex:1}}><Text style={{color:C.white,fontWeight:'800',fontSize:13}}>{item.actorName||'VORQYNE'}</Text><Text style={{color:C.muted,fontSize:12,marginTop:4,lineHeight:17}}>{item.message||'Új esemény történt a fiókodban.'}</Text><Text style={{color:'#887DA2',fontSize:10,marginTop:5}}>{new Date(item.created_at).toLocaleString('hu-HU')}</Text></View>
      {!item.read_at?<View style={{width:8,height:8,borderRadius:4,backgroundColor:C.pink}}/>:null}
     </GlassCard>
    </TouchableOpacity>)
   }
   {busy?<ActivityIndicator color={C.purple}/>:null}
   </>}
  </PullRefreshScrollView></KeyboardSafeView>
  {!embedded&&<PrimaryNav />}
 </SafeAreaView>;
}
export default function Notifications(){return <NotificationsPanel/>;}
