import {useAppTheme} from '@/lib/appTheme';
import React,{useEffect,useState} from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {LinearGradient} from 'expo-linear-gradient';
import {router,useLocalSearchParams} from 'expo-router';
import {C} from '@/lib/theme';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import VorqyneDialog from '@/components/VorqyneDialog';
import {supabase} from './supabase';
import {loadAgeBand,isMinor} from '@/lib/ageAssurance';
import {NotificationsPanel} from './notifications';
import {KeyboardSafeView} from '@/components/KeyboardSafeView';
import {PullRefreshScrollView,usePullRefresh} from '@/components/PullRefresh';
import {useT} from '@/lib/i18n/translations';
export default function PrivateMessages(){
 useAppTheme();
 const t=useT();
 const params=useLocalSearchParams<{postId?:string;to?:string;tab?:string}>();
 const [tab,setTab]=useState<'messages'|'notifications'>(params.tab==='notifications'?'notifications':'messages');
 const [username,setUsername]=useState(params.to??'');
 const [body,setBody]=useState(params.postId?'Nézd meg ezt a videót a VORQYNE-on!':'');
 const [rows,setRows]=useState<any[]>([]);
 const [myId,setMyId]=useState<string|null>(null);
 const [people,setPeople]=useState<Record<string,any>>({});
 const [error,setError]=useState<string|null>(null);
 async function load(){const {data:auth}=await supabase.auth.getUser();if(!auth.user)return;setMyId(auth.user.id);
  const {data}=await supabase.from('direct_messages').select('*').or(`sender_id.eq.${auth.user.id},recipient_id.eq.${auth.user.id}`).order('created_at',{ascending:false}).limit(100);
  const list=[...(data??[])].reverse();setRows(list);
  const ids=[...new Set(list.flatMap((r:any)=>[r.sender_id,r.recipient_id]))];
  if(ids.length){const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id',ids);
   setPeople(Object.fromEntries((profiles??[]).map((p:any)=>[p.id,p])));}}
 useEffect(()=>{void load();},[]);
 const {refreshing,onRefresh}=usePullRefresh(load);
 async function send(){const {data:auth}=await supabase.auth.getUser();if(!auth.user)return;
  const name=username.replace('@','').trim().toLowerCase();
  if(!name||!body.trim())return;
  const {data:profile}=await supabase.from('profiles').select('id').ilike('username',name).maybeSingle();
  if(!profile){setError('Nem található ilyen felhasználó.');return;}
  if(isMinor(await loadAgeBand())){
   const [{data:f1},{data:f2}]=await Promise.all([
    supabase.from('follows').select('follower_id').eq('follower_id',auth.user.id).eq('following_id',profile.id).maybeSingle(),
    supabase.from('follows').select('follower_id').eq('follower_id',profile.id).eq('following_id',auth.user.id).maybeSingle()]);
   if(!f1||!f2){setError('16–17 évesen csak kölcsönös követés esetén küldhetsz privát üzenetet.');return;}
  }
  const {error:err}=await supabase.from('direct_messages').insert({sender_id:auth.user.id,recipient_id:profile.id,body:body.trim(),post_id:params.postId||null});
  if(err)setError(err.message);else{setBody('');void load();}}
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <LinearGradient colors={[C.bg2,C.bg]} style={{flex:1}}><KeyboardSafeView>
   <View style={{flexDirection:'row',alignItems:'center',gap:12,padding:16,borderBottomWidth:1,borderBottomColor:'#C9A24B33'}}>
    <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color={C.white}/></TouchableOpacity>
    <View style={{flex:1}}>
     <Text style={{color:C.white,fontSize:20,fontWeight:'900'}}>{t('messages')}</Text>
     <Text style={{color:C.muted,fontSize:12}}>Csak ti látjátok egymás üzeneteit</Text>
    </View>
    <Ionicons name="chatbubble-ellipses" size={24} color="#C9A24B"/>
   </View>
   <View style={{flexDirection:'row',marginHorizontal:16,marginTop:12,borderWidth:1,borderColor:'#C9A24B55',borderRadius:999,padding:4,backgroundColor:C.input}}>
    {(['messages','notifications'] as const).map(key=>(
     <TouchableOpacity key={key} onPress={()=>setTab(key)} accessibilityRole="button" accessibilityState={{selected:tab===key}} style={{flex:1,borderRadius:999,overflow:'hidden'}}>
      {tab===key
       ?<LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x:0,y:0}} end={{x:1,y:0}} style={{paddingVertical:9,alignItems:'center'}}><Text style={{color:'white',fontWeight:'900',fontSize:14}}>{t(key)}</Text></LinearGradient>
       :<View style={{paddingVertical:9,alignItems:'center'}}><Text style={{color:C.muted,fontWeight:'900',fontSize:14}}>{t(key)}</Text></View>}
     </TouchableOpacity>))}
   </View>
   {tab==='notifications'?<View style={{flex:1}}><NotificationsPanel embedded/></View>:<>
   <View style={{paddingHorizontal:16,paddingTop:12}}>
    <TextInput value={username} onChangeText={setUsername} placeholder="@felhasználónév, akinek írsz" placeholderTextColor={C.muted} autoCapitalize="none" style={{color:C.white,backgroundColor:C.input,borderWidth:1,borderColor:'#C9A24B55',borderRadius:18,paddingHorizontal:16,paddingVertical:12}}/>
   </View>
   <PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{flex:1}} contentContainerStyle={{flexGrow:1,padding:16,gap:10,paddingBottom:24}} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    {rows.length===0&&<Text style={{color:C.muted,textAlign:'center',marginTop:40}}>Még nincs üzeneted. Írj valakinek!</Text>}
    {rows.map(r=>{const mine=r.sender_id===myId;const other=people[mine?r.recipient_id:r.sender_id];
     return <View key={r.id} style={{flexDirection:'row',justifyContent:mine?'flex-end':'flex-start',alignItems:'flex-end',gap:8}}>
      {!mine&&<AvatarWithFrame size={32} uri={other?.avatar_url} name={other?.display_name||other?.username} userId={other?.id}/>}
      <View style={{maxWidth:'76%'}}>
       {!mine&&<View style={{flexDirection:'row',alignItems:'center',gap:5,marginBottom:3,marginLeft:4}}><Text style={{color:C.muted,fontSize:11,fontWeight:'800'}}>{other?.display_name||formatProfileHandle(other)}</Text><VerifiedBadge role={other?.role} height={15}/><LevelBadge level={0} compact role={other?.role}/><OwnerBadge role={other?.role} height={15}/></View>}
       {mine
        ?<LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:20,borderBottomRightRadius:6,paddingHorizontal:15,paddingVertical:11}}>
          <Text style={{color:'white',fontSize:15,lineHeight:20}}>{r.body}</Text>
         </LinearGradient>
        :<View style={{backgroundColor:C.panel2,borderWidth:1,borderColor:'#C9A24B44',borderRadius:20,borderBottomLeftRadius:6,paddingHorizontal:15,paddingVertical:11}}>
          <Text style={{color:C.white,fontSize:15,lineHeight:20}}>{r.body}</Text>
         </View>}
       <Text style={{color:'#7E7398',fontSize:10,marginTop:3,textAlign:mine?'right':'left'}}>{new Date(r.created_at).toLocaleTimeString('hu-HU',{hour:'2-digit',minute:'2-digit'})}</Text>
      </View>
     </View>;})}
   </PullRefreshScrollView>
   <View style={{flexDirection:'row',alignItems:'center',gap:10,padding:14,paddingBottom:34,borderTopWidth:1,borderTopColor:'#C9A24B33'}}>
    <TextInput value={body} onChangeText={setBody} placeholder="Üzenet…" placeholderTextColor={C.muted} multiline style={{flex:1,color:C.white,backgroundColor:C.input,borderWidth:1,borderColor:'#C9A24B55',borderRadius:22,paddingHorizontal:16,paddingVertical:12,maxHeight:100}}/>
    <TouchableOpacity onPress={send} style={{width:48,height:48,borderRadius:24,overflow:'hidden'}}>
     <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} style={{flex:1,alignItems:'center',justifyContent:'center'}}>
      <Ionicons name="send" size={21} color="white"/>
     </LinearGradient>
    </TouchableOpacity>
   </View>
   </>}
  </KeyboardSafeView></LinearGradient>
  {!!error&&<VorqyneDialog visible title="Privát üzenet" message={error} options={[{label:'Rendben',icon:'checkmark',onPress:()=>{}}]} onClose={()=>setError(null)}/>}
 </SafeAreaView>;
}
