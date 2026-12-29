import {useAppTheme} from '@/lib/appTheme';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, Switch, TextInput, Image, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { useFocusEffect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { PrimaryNav } from '@/components/PrimaryNav';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { notificationsBackdrop } from '@/components/NotificationsBackdrop';
import { supabase } from './supabase';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PullRefreshScrollView, usePullRefresh } from '@/components/PullRefresh';
import { useT, useTr} from '@/lib/i18n/translations';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';

type Notice = { id:string; actor_id:string|null; notification_type:'follow'|'like'|'comment'|'gift'|'system'; entity_id:string|null; message:string; read_at:string|null; created_at:string; actorName?:string; actorAvatar?:string|null; actorRole?:string|null };
const filters = [{label:'Összes',key:'all'},{label:'Követés',key:'follow'},{label:'Ajándék',key:'gift'},{label:'Rendszer',key:'system'}];

// Modern premium type badge on the avatar's bottom-right corner (v4):
// dark glass disc, thin neon glow, glossy gradient glyph, no frame.
const badgeFor = (type:string):{icon:string;colors:[string,string]} =>
  type==='follow'?{icon:'person',colors:['#F2DCA8','#B98A3E']}:
  type==='like'?{icon:'heart',colors:['#CA9721','#CA9721']}:
  type==='gift'?{icon:'gift',colors:['#9FC2E1','#CA9721']}:
  type==='comment'?{icon:'chatbubble-ellipses',colors:['#EAF6FB','#8FB8CC']}:
  {icon:'sparkles',colors:['#A3C5E2','#CA9721']};

function TypeBadge({type}:{type:string}){
 const b=badgeFor(type);
 return <View style={{position:'absolute',right:-3,bottom:-3,width:25,height:25,borderRadius:13,backgroundColor:'rgba(8,16,30,.92)',alignItems:'center',justifyContent:'center',shadowColor:'#CA9721',shadowOpacity:.65,shadowRadius:7,shadowOffset:{width:0,height:0},elevation:5}}>
  <LinearGradient colors={b.colors} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:21,height:21,borderRadius:11,alignItems:'center',justifyContent:'center'}}>
   <Ionicons name={b.icon as any} size={12} color="#FFFFFF"/>
   {type==='follow'?<View style={{position:'absolute',right:1,bottom:1,width:9,height:9,borderRadius:5,backgroundColor:'#CA9721',alignItems:'center',justifyContent:'center'}}><Ionicons name="add" size={7} color="#FFFFFF"/></View>:null}
  </LinearGradient>
 </View>;
}

function relativeTime(iso:string){
 const diff=Date.now()-new Date(iso).getTime();
 const min=Math.floor(diff/60000);
 if(min<1)return 'most';
 if(min<60)return min+' perce';
 const h=Math.floor(min/60);
 if(h<24)return h+(h===1?' órája':' órája');
 const d=Math.floor(h/24);
 if(d<7)return d+(d===1?' napja':' napja');
 return new Date(iso).toLocaleDateString('hu-HU');
}

const getGlass=()=>({backgroundColor:C.glass,borderRadius:24,shadowColor:'#000000',shadowOpacity:.35,shadowRadius:16,shadowOffset:{width:0,height:6},elevation:6} as const);

export function NotificationsPanel({embedded=false}:{embedded?:boolean}={}){
 const {mode:themeMode}=useAppTheme();
 const t=useT(); const tr=useTr();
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
 const visible=useMemo(()=>rows.filter(x=>{
  const prefKey=x.notification_type==='like'?'like':x.notification_type==='comment'?'comment':x.notification_type==='system'&&/live/i.test(x.message||'')?'live':x.notification_type==='system'&&/megoszt/i.test(x.message||'')?'share':null;
  if(prefKey&&prefs[prefKey]===false)return false;
  if(prefKey==='live'&&watchNames.trim()){const names=watchNames.split(',').map(v=>v.trim().replace(/^@/,'').toLocaleLowerCase('hu')).filter(Boolean);const actor=(x.actorName||'').replace(/^@/,'').toLocaleLowerCase('hu');if(names.length&&!names.includes(actor))return false;}
  return active==='all'||(active==='follow'&&x.notification_type==='follow')||(active==='gift'&&x.notification_type==='gift')||(active==='system'&&x.notification_type==='system');
 }),[rows,active,prefs,watchNames]);
 const load=useCallback(async()=>{
  setLoading(true);
  const {data:auth}=await supabase.auth.getUser();
  if(!auth.user){setRows([]);setLoading(false);return;}
  const {data,error}=await supabase.from('notifications').select('id,actor_id,notification_type,entity_id,message,read_at,created_at').eq('recipient_id',auth.user.id).order('created_at',{ascending:false}).limit(80);
  if(error){Alert.alert('Értesítések',error.message);setLoading(false);return;}
  const notices=(data??[]) as Notice[];
  const actorIds=[...new Set(notices.map(n=>n.actor_id).filter(Boolean))] as string[];
  let names=new Map<string,string>();
  let avatars=new Map<string,string|null>(); let roles=new Map<string,string|null>();
  if(actorIds.length){const {data:profiles}=await supabase.from('profiles').select('id,display_name,username,avatar_url,role').in('id',actorIds);(profiles??[]).forEach(p=>{names.set(p.id,p.display_name||('@'+(p.username||'alkoto')));avatars.set(p.id,(p as any).avatar_url||null);roles.set(p.id,(p as any).role||null);});}
  setRows(notices.map(n=>({...n,actorName:n.actor_id?names.get(n.actor_id):undefined,actorAvatar:n.actor_id?avatars.get(n.actor_id):null,actorRole:n.actor_id?roles.get(n.actor_id):null})));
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
 return <View style={{flex:1,backgroundColor:C.bg}}>
  {!embedded&&themeMode==='vorqyne'&&<>
   <Image source={{uri:notificationsBackdrop}} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%'}}/>
   <LinearGradient colors={['rgba(5,4,16,.18)','rgba(5,4,16,.34)','rgba(5,4,16,.62)']} locations={[0,.55,1]} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/>
  </>}
  <KeyboardSafeView><PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{flex:1}} contentContainerStyle={{flexGrow:1,paddingHorizontal:18,paddingTop:embedded?12:insets.top+12,paddingBottom:embedded?24:122+insets.bottom}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
   {!embedded&&<View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
    <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/profile')} accessibilityRole="button" accessibilityLabel="Vissza" style={{width:46,height:46,borderRadius:16,backgroundColor:C.glass,alignItems:'center',justifyContent:'center'}}><Ionicons name="chevron-back" size={25} color={C.white}/></TouchableOpacity>
    <Text style={{color:C.white,fontSize:20,fontWeight:'900'}}>{t('notifications')}</Text>
    <TouchableOpacity onPress={markAll} disabled={!unread||busy} accessibilityRole="button" accessibilityLabel={tr("Összes értesítés olvasottnak jelölése")} accessibilityState={{disabled:!unread||busy}} style={{width:46,height:46,borderRadius:16,backgroundColor:C.glass,alignItems:'center',justifyContent:'center',opacity:unread?1:.4}}><Ionicons name="checkmark-done" size={23} color={C.cyan}/></TouchableOpacity>
   </View>}
   {showSettings?<>
   <TouchableOpacity onPress={()=>setShowSettings(false)} style={{flexDirection:'row',alignItems:'center',gap:6,marginBottom:14}} accessibilityRole="button" accessibilityLabel={tr("Vissza az értesítésekhez")}><Ionicons name="chevron-back" size={22} color={C.white}/><Text style={{color:C.white,fontSize:17,fontWeight:'900'}}>{tr("Értesítés beállításai")}</Text></TouchableOpacity>
   <View style={{...getGlass(),padding:18,marginBottom:14}}><Text style={{color:C.white,fontWeight:'900',marginBottom:8}}>{tr("Miről kérsz értesítést?")}</Text>
   {[['like',tr("Kedvelik a videómat")],['comment',tr("Hozzászólnak")],['share',tr("Megosztják")],['live',tr("Kijelölt személy LIVE-ot indít")]].map(([k,label])=><View key={k} style={{flexDirection:'row',alignItems:'center',paddingVertical:7}}><Text style={{color:C.white,flex:1}}>{label}</Text><Switch value={!!prefs[k]} onValueChange={v=>togglePref(k,v)}/></View>)}
   <TextInput value={watchNames} onChangeText={async v=>{setWatchNames(v);await AsyncStorage.setItem('@vorqyne/notify-live-names',v);}} placeholder={tr("@név, @név2 — LIVE értesítéshez")} placeholderTextColor={C.muted} style={{color:C.white,backgroundColor:C.input,borderRadius:14,padding:12,marginTop:8}}/></View>
   </>:<>
   <Text style={{color:'#BCD5EA',fontSize:12,fontWeight:'900',letterSpacing:3}}>VORQYNE / COMMUNITY</Text>
   <Text style={{color:C.white,fontSize:40,fontWeight:'900',marginTop:6}}>{tr("Neked szól")}</Text>
   <Text style={{color:C.muted,fontSize:15,marginTop:5}}>{unread?unread+' olvasatlan értesítés':tr("Minden értesítésed naprakész.")}</Text>
   <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:14,marginBottom:16}}>
    <View style={{width:9,height:9,borderRadius:5,backgroundColor:'#CA9721'}}/>
    <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x:0,y:0}} end={{x:1,y:0}} style={{flex:1,height:2,borderRadius:1}}/>
   </View>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginHorizontal:-18,marginBottom:16}} contentContainerStyle={{paddingHorizontal:18,gap:8,alignItems:'center'}}>
    {filters.map(f=>f.key===active?
     <TouchableOpacity key={f.key} onPress={()=>setActive(f.key)} accessibilityRole="button" accessibilityState={{selected:true}}><LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:999,paddingHorizontal:16,paddingVertical:10}}><Text style={{color:'white',fontWeight:'900',fontSize:13}}>{f.label}</Text></LinearGradient></TouchableOpacity>:
     <TouchableOpacity key={f.key} onPress={()=>setActive(f.key)} accessibilityRole="button" style={{borderRadius:999,paddingHorizontal:16,paddingVertical:10,backgroundColor:C.glass}}><Text style={{color:C.muted,fontWeight:'800',fontSize:13}}>{f.label}</Text></TouchableOpacity>)}
    <TouchableOpacity onPress={()=>setShowSettings(true)} accessibilityRole="button" accessibilityLabel={tr("Értesítés beállításai")} style={{flexDirection:'row',alignItems:'center',gap:6,borderRadius:999,paddingHorizontal:14,paddingVertical:10,backgroundColor:C.glass}}><Ionicons name="settings" size={15} color="#CA9721"/><Text style={{color:C.white,fontWeight:'900',fontSize:13}}>{tr("Beállítás")}</Text></TouchableOpacity>
   </ScrollView>
   {loading?<ActivityIndicator color={C.purple} style={{margin:30}}/>:visible.length===0?
    <View style={{alignItems:'center',paddingTop:44,paddingHorizontal:24}}>
     <View style={{width:96,height:96,borderRadius:48,backgroundColor:'rgba(56,121,178,.16)',alignItems:'center',justifyContent:'center',shadowColor:'#000000',shadowOpacity:.55,shadowRadius:24,shadowOffset:{width:0,height:0},elevation:8}}>
      <Ionicons name="notifications-outline" size={46} color="#BCD5EA"/>
      <View style={{position:'absolute',bottom:20,width:9,height:9,borderRadius:5,backgroundColor:'#CA9721'}}/>
     </View>
     <Text style={{color:C.white,fontSize:19,fontWeight:'900',marginTop:20,textAlign:'center'}}>{tr("Még nincs értesítés")}</Text>
     <Text style={{color:C.muted,fontSize:13,lineHeight:19,marginTop:7,textAlign:'center'}}>{tr("Ha valaki követ, kedvel, hozzászól vagy ajándékot küld, itt fogod látni.")}</Text>
    </View>:
    visible.map(item=><TouchableOpacity key={item.id} activeOpacity={.85} onPress={()=>void markOne(item)} style={{marginBottom:12}}>
     <View style={{...getGlass(),flexDirection:'row',alignItems:'center',gap:14,padding:16,backgroundColor:item.read_at?C.glass:C.panel2}}>
      <View>
       <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:60,height:60,borderRadius:30,padding:2,alignItems:'center',justifyContent:'center'}}>
        <AvatarWithFrame size={56} uri={item.actorAvatar} name={item.actorName} userId={item.actor_id}/>
       </LinearGradient>
       <TypeBadge type={item.notification_type}/>
      </View>
      <View style={{flex:1}}>
       <View style={{flexDirection:'row',alignItems:'flex-start',gap:8}}>
        <Text style={{color:C.white,fontWeight:'900',fontSize:16}} numberOfLines={1}>{item.actorName||'VORQYNE'}</Text><VerifiedBadge role={item.actorRole} height={17}/><LevelBadge level={0} compact role={item.actorRole}/><OwnerBadge role={item.actorRole} height={17}/>
        <Text style={{color:C.muted,fontSize:12}}>{relativeTime(item.created_at)}</Text>
       </View>
       <Text style={{color:C.muted,fontSize:14,marginTop:4,lineHeight:19}}>{item.message||'Új esemény történt a fiókodban.'}</Text>
      </View>
      {!item.read_at?<View style={{width:11,height:11,borderRadius:6,backgroundColor:'#CA9721',shadowColor:'#CA9721',shadowOpacity:.9,shadowRadius:6,shadowOffset:{width:0,height:0},elevation:4}}/>:null}
     </View>
    </TouchableOpacity>)
   }
   {busy?<ActivityIndicator color={C.purple}/>:null}
   </>}
  </PullRefreshScrollView></KeyboardSafeView>
  {!embedded&&<PrimaryNav />}
 </View>;
}
export default function Notifications(){
 useAppTheme();return <NotificationsPanel/>;}
