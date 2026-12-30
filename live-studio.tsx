import React,{useCallback,useEffect,useRef,useState} from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import {SafeAreaView,View,Text,ScrollView,TextInput,TouchableOpacity,ActivityIndicator,Alert,Share,Keyboard,Platform,BackHandler} from 'react-native';
import {router} from 'expo-router';
import * as Linking from 'expo-linking';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {LinearGradient} from 'expo-linear-gradient';
import {LiveKitRoom,VideoTrack,useTracks,useLocalParticipant,AudioSession} from '@livekit/react-native';
import {Track} from 'livekit-client';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {C} from '@/lib/theme';
import {useAppTheme} from '@/lib/appTheme';
import {Screen,H,GlassCard} from '@/components/PremiumUI';
import {useKeyboardHeight} from '@/components/KeyboardSafeView';
import {GiftArtwork,GiftEffect} from '@/components/GiftArtwork';
import {BrandMark,Wordmark} from '@/components/Brand';
import {supabase} from './supabase';
import {loadAgeBand,canLiveOrPurchase,ADULT_ONLY_MESSAGE} from '@/lib/ageAssurance';
import {appendGiftEffectQueue,canFinishGiftEffect,getGiftEffectDuration,type GiftEffectEvent} from './lib/giftEffectQueue';

type Connection={token:string;serverUrl:string;sessionId:string;roomName:string;canPublish:boolean};
type ChatItem={id:string;user_id:string;body:string;created_at:string;username?:string;role?:string|null};

function StudioAction({icon,label,onPress,active=false,danger=false,disabled=false}:{icon:any;label:string;onPress:()=>void;active?:boolean;danger?:boolean;disabled?:boolean}){
 return <TouchableOpacity onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} style={{alignItems:'center',justifyContent:'center',gap:6,opacity:disabled?0.5:1}}>
  <View style={{width:54,height:54,borderRadius:27,backgroundColor:danger?'#A57C1D':active?'#C6932C':'#111527E8',borderWidth:1,borderColor:danger?'#C6932C':active?'#F1DCAB':'#8AAECD77',alignItems:'center',justifyContent:'center',shadowColor:active?'#C6932C':'#000',shadowOpacity:active?0.4:0,shadowRadius:12}}>
   <Ionicons name={icon} size={23} color="white"/>
  </View>
  <Text style={{color:'#F1F6FA',fontSize:9,fontWeight:'800'}}>{label}</Text>
 </TouchableOpacity>;
}

function CameraPreview({onStop,session}:{onStop:()=>void;session:Connection}){
 const tracks=useTracks([Track.Source.Camera]);
 const {localParticipant}=useLocalParticipant();
 const [cameraOn,setCameraOn]=useState(true);
 const [micOn,setMicOn]=useState(true);
 const [busy,setBusy]=useState(false);
 const [facing,setFacing]=useState<'user'|'environment'>('user');
 const [duration,setDuration]=useState(0);
 const [viewers,setViewers]=useState(0);
 const [likesTotal,setLikesTotal]=useState(0);
 const [messages,setMessages]=useState<ChatItem[]>([]);
 const [draft,setDraft]=useState('');
 const [sending,setSending]=useState(false);
 const [giftEffectQueue,setGiftEffectQueue]=useState<GiftEffectEvent[]>([]);
 const [activeGiftEffect,setActiveGiftEffect]=useState<GiftEffectEvent|null>(null);
 const [displayedGiftEffectId,setDisplayedGiftEffectId]=useState<string|null>(null);
 const activeGiftEffectIdRef=useRef<string|null>(null);
 const seenGiftEventIds=useRef<Set<string>>(new Set());
 const [controlsOpen,setControlsOpen]=useState(false);
 const startedAt=useRef(Date.now());
 const insets=useSafeAreaInsets();
 const keyboardHeight=useKeyboardHeight();

 useEffect(()=>{const timer=setInterval(()=>setDuration(Math.floor((Date.now()-startedAt.current)/1000)),1000);return()=>clearInterval(timer);},[]);

 const finishGiftEffect=useCallback((eventId:string)=>{
  if(!canFinishGiftEffect(activeGiftEffectIdRef.current,eventId))return;
  activeGiftEffectIdRef.current=null;
  setActiveGiftEffect(current=>current?.id===eventId?null:current);
  setDisplayedGiftEffectId(null);
 },[]);

 useEffect(()=>{
  if(activeGiftEffect||giftEffectQueue.length===0)return;
  const [next,...remaining]=giftEffectQueue;
  activeGiftEffectIdRef.current=next.id;
  setActiveGiftEffect(next);
  setDisplayedGiftEffectId(null);
  setGiftEffectQueue(remaining);
 },[activeGiftEffect,giftEffectQueue]);

 useEffect(()=>{
  if(!activeGiftEffect)return;
  const eventId=activeGiftEffect.id;
  const fallback=setTimeout(()=>finishGiftEffect(eventId),getGiftEffectDuration(activeGiftEffect.giftName)+5000);
  return()=>clearTimeout(fallback);
 },[activeGiftEffect?.id,finishGiftEffect]);

 useEffect(()=>{
  if(!activeGiftEffect||displayedGiftEffectId!==activeGiftEffect.id)return;
  const eventId=activeGiftEffect.id;
  const timer=setTimeout(()=>finishGiftEffect(eventId),getGiftEffectDuration(activeGiftEffect.giftName));
  return()=>clearTimeout(timer);
 },[activeGiftEffect?.id,displayedGiftEffectId,finishGiftEffect]);

 useEffect(()=>{
  let active=true;
  const load=async()=>{
   const [{data:live},{data:chat}]=await Promise.all([
    supabase.from('live_sessions').select('current_viewers,likes_total').eq('id',session.sessionId).maybeSingle(),
    supabase.from('live_chat_messages').select('id,user_id,body,created_at').eq('live_session_id',session.sessionId).order('created_at',{ascending:false}).limit(4)
   ]);
   if(!active)return;
   setViewers(live?.current_viewers??0);
   setLikesTotal(live?.likes_total??0);
   const rows=(chat??[]) as ChatItem[];
   if(rows.length){
    const ids=[...new Set(rows.map(row=>row.user_id))];
    const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,role').in('id',ids);
    const names=new Map((profiles??[]).map(p=>[p.id,formatProfileHandle(p)])); const roles=new Map((profiles??[]).map(p=>[p.id,(p as any).role]));
    if(active)setMessages(rows.reverse().map(row=>({...row,username:names.get(row.user_id)??'VORQYNE-tag',role:roles.get(row.user_id)})));
   }
  };
  void load().catch(error=>console.warn('LIVE studio initial data:',error));
  const chatChannel=supabase.channel('studio-chat-'+session.sessionId)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'live_chat_messages',filter:'live_session_id=eq.'+session.sessionId},async payload=>{
    const row=payload.new as ChatItem;
    const {data:profile}=await supabase.from('profiles').select('username,display_name,role').eq('id',row.user_id).maybeSingle();
    if(active)setMessages(current=>[...current.slice(-3),{...row,username:formatProfileHandle(profile),role:(profile as any)?.role}]);
   }).subscribe();
  const statsChannel=supabase.channel('studio-stats-'+session.sessionId)
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'live_sessions',filter:'id=eq.'+session.sessionId},payload=>{
    const row=payload.new as {current_viewers?:number;likes_total?:number};
    if(active&&typeof row.current_viewers==='number')setViewers(row.current_viewers);
    if(active&&typeof row.likes_total==='number')setLikesTotal(row.likes_total);
   }).subscribe();
  const giftChannel=supabase.channel('studio-gifts-'+session.sessionId)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'gift_events',filter:'live_session_id=eq.'+session.sessionId},async payload=>{
    const row=payload.new as {id:string;gift_id:string;quantity:number};
    if(!row.id||seenGiftEventIds.current.has(row.id))return;
    seenGiftEventIds.current.add(row.id);
    const {data:gift}=await supabase.from('gifts').select('id,name').eq('id',row.gift_id).maybeSingle();
    if(active&&gift){
     setGiftEffectQueue(current=>appendGiftEffectQueue(current,{
      id:row.id,
      giftId:gift.id,
      giftName:gift.name,
      quantity:row.quantity,
      receivedAt:Date.now(),
     }));
    }
   }).subscribe();
  return()=>{active=false;void supabase.removeChannel(chatChannel);void supabase.removeChannel(statsChannel);void supabase.removeChannel(giftChannel);};
 },[session.sessionId]);

 async function toggleCamera(){
  if(busy)return;setBusy(true);
  try{await localParticipant.setCameraEnabled(!cameraOn);setCameraOn(!cameraOn);}
  catch(error){Alert.alert('Kamera',error instanceof Error?error.message:'Nem sikerült módosítani a kamerát.');}
  finally{setBusy(false);}
 }
 async function toggleMic(){
  if(busy)return;setBusy(true);
  try{await localParticipant.setMicrophoneEnabled(!micOn);setMicOn(!micOn);}
  catch(error){Alert.alert('Mikrofon',error instanceof Error?error.message:'Nem sikerült módosítani a mikrofont.');}
  finally{setBusy(false);}
 }
 async function switchCamera(){
  if(busy||!cameraOn)return;setBusy(true);
  const next=facing==='user'?'environment':'user';
  try{
   const publication=localParticipant.getTrackPublication(Track.Source.Camera);
   const track=publication?.track as unknown as {restartTrack?:(options:{facingMode:'user'|'environment'})=>Promise<void>}|undefined;
   if(!track?.restartTrack)throw new Error('A kameraváltás ezen az eszközön nem érhető el.');
   await track.restartTrack({facingMode:next});
   setFacing(next);
  }catch(error){Alert.alert('Kameraváltás',error instanceof Error?error.message:'Nem sikerült kamerát váltani.');}
  finally{setBusy(false);}
 }
 async function sendMessage(){
  const body=draft.trim();if(!body||sending)return;
  const {data:auth}=await supabase.auth.getUser();
  if(!auth.user){Alert.alert('Bejelentkezés szükséges','A LIVE-chat használatához jelentkezz be.');return;}
  setSending(true);
  const {error}=await supabase.from('live_chat_messages').insert({live_session_id:session.sessionId,user_id:auth.user.id,body});
  setSending(false);
  if(error)Alert.alert('Chat',error.message);else{setDraft('');Keyboard.dismiss();}
 }
 async function shareLive(){
  try{const url=Linking.createURL('live-viewer',{queryParams:{sessionId:session.sessionId}});await Share.share({message:'Csatlakozz a VORQYNE LIVE közvetítésemhez! '+url});}
  catch{Alert.alert('Megosztás','Most nem sikerült megosztani a közvetítést.');}
 }
 function confirmStop(){
  Alert.alert('LIVE közvetítés lezárása?','A nézők számára is véget ér az adás.',[
   {text:'Mégsem',style:'cancel'},
   {text:'Adás leállítása',style:'destructive',onPress:onStop}
  ]);
 }
 const clock=String(Math.floor(duration/60)).padStart(2,'0')+':'+String(duration%60).padStart(2,'0');
 const cameraTrack=tracks.find(t=>t.participant.isLocal);
 const gridTracks=tracks.slice(0,7);
 return <View style={{flex:1,backgroundColor:'#04080B'}}>
  {gridTracks.length?<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,flexDirection:'row',flexWrap:'wrap'}}>{gridTracks.map(t=><View key={t.participant.identity+t.source} style={{width:gridTracks.length===1?'100%':'50%',height:gridTracks.length<=2?'100%':gridTracks.length<=4?'50%':'33.333%',borderWidth:1,borderColor:'#FFFFFF33'}}><VideoTrack trackRef={t} style={{width:'100%',height:'100%'}}/></View>)}</View>:
   <LinearGradient colors={['#152533','#090B1A','#050711']} style={{position:'absolute',top:0,left:0,right:0,bottom:0,alignItems:'center',justifyContent:'center'}}>
    <Ionicons name="videocam-off" size={54} color="#A8C7E3"/><Text style={{color:'white',fontWeight:'900',marginTop:12}}>Kamera előnézet</Text><Text style={{color:'#BBAED0',fontSize:11,marginTop:5}}>Ellenőrizd a kameraengedélyeket.</Text>
   </LinearGradient>}
  <LinearGradient pointerEvents="none" colors={['#04080BD9','#04080B00','#04080B00','#04080BEB']} locations={[0,.25,.58,1]} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/>
  <View style={{position:'absolute',top:Platform.OS==='ios'?12:18,left:14,right:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'#0D171FD9',borderWidth:1,borderColor:'#C6932C88',borderRadius:18,paddingHorizontal:12,paddingVertical:8}}>
    <View style={{width:7,height:7,borderRadius:4,backgroundColor:'#C6932C'}}/><Text style={{color:'white',fontSize:11,fontWeight:'900',letterSpacing:1}}>ÉLŐ</Text><Text style={{color:'#DFEBF5',fontSize:11,fontWeight:'800'}}>{clock}</Text>
   </View>
   <View style={{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#0D171FD9',borderRadius:18,borderWidth:1,borderColor:'#FFFFFF33',paddingHorizontal:11,paddingVertical:8}}>
    <Ionicons name="eye-outline" size={15} color="white"/><Text style={{color:'white',fontSize:11,fontWeight:'900'}}>{viewers}</Text><Text style={{color:'#CBBBD8',fontSize:9}}>néző</Text><View style={{width:1,height:14,backgroundColor:'#FFFFFF35',marginHorizontal:3}}/><Ionicons name="sparkles" size={14} color="#BCD5EA"/><Text style={{color:'#DFEBF5',fontSize:11,fontWeight:'900'}}>{likesTotal.toLocaleString('hu-HU')}</Text>
   </View>

  </View>
  <View style={{position:'absolute',top:Platform.OS==='ios'?64:72,left:15,right:82,flexDirection:'row',alignItems:'center',gap:8}}>
   <BrandMark size={29}/>
   <View style={{alignItems:'flex-start'}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:7}}><Wordmark compact/><Text style={{color:'#D6E5F2',fontSize:9,fontWeight:'900',letterSpacing:1.6}}>LIVE</Text></View>
    <Text style={{color:'#E3EDF6',fontSize:10,marginTop:2,textShadowColor:'#000',textShadowRadius:6}}>A közvetítésed · Közösség</Text>
   </View>
  </View>
  {activeGiftEffect&&<View pointerEvents="none" style={{position:'absolute',top:activeGiftEffect.giftName.toLowerCase()==='nexus'?'4%':'13%',left:0,right:0,alignItems:'center',zIndex:30}}><GiftEffect key={activeGiftEffect.id} eventId={activeGiftEffect.id} id={activeGiftEffect.giftId} name={activeGiftEffect.giftName} quantity={activeGiftEffect.quantity} onDisplay={()=>{if(activeGiftEffectIdRef.current===activeGiftEffect.id)setDisplayedGiftEffectId(activeGiftEffect.id);}} onError={message=>{console.warn('[GiftEffectMetrics] studio playback failed',activeGiftEffect.id,message);finishGiftEffect(activeGiftEffect.id);}}/></View>}
  <View style={{position:'absolute',left:12,right:controlsOpen?118:54,bottom:88+insets.bottom+keyboardHeight,gap:5}}>
   {messages.slice(-4).map(item=><View key={item.id} style={{alignSelf:'flex-start',maxWidth:'100%',backgroundColor:'#0A0B16B8',borderRadius:13,borderWidth:1,borderColor:'#FFFFFF22',paddingHorizontal:10,paddingVertical:6}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:5,flexWrap:'wrap'}}><Text style={{color:'#D6E5F2',fontSize:11,fontWeight:'900'}}>{item.username||'VORQYNE-tag'}</Text><VerifiedBadge role={item.role} height={14}/><LevelBadge level={0} compact role={item.role}/><OwnerBadge role={item.role} height={14}/><Text style={{color:'white',fontSize:11}}>{item.body}</Text></View>
   </View>)}
  </View>
  {controlsOpen&&<ScrollView style={{position:'absolute',right:54,top:'18%',maxHeight:'52%'}} contentContainerStyle={{alignItems:'center',gap:10,backgroundColor:'#090A16ED',borderWidth:1,borderColor:'#78A3C899',borderRadius:24,paddingHorizontal:9,paddingVertical:13,shadowColor:'#000000',shadowOpacity:.22,shadowRadius:18,elevation:12}}>
   <StudioAction icon={micOn?'mic':'mic-off'} label={micOn?'Mikrofon':'Néma'} onPress={toggleMic} active={!micOn} disabled={busy}/>
   <StudioAction icon={cameraOn?'videocam':'videocam-off'} label={cameraOn?'Kamera':'Kikapcsolva'} onPress={toggleCamera} active={!cameraOn} disabled={busy}/>
   <StudioAction icon="camera-reverse-outline" label="Kameraváltás" onPress={switchCamera} disabled={busy||!cameraOn}/>
   <StudioAction icon="share-social-outline" label="Megosztás" onPress={shareLive}/>
   <StudioAction icon="people-outline" label="Vendégek" onPress={()=>router.push('/live-guests')}/>
   <StudioAction icon="shield-checkmark-outline" label="Moderálás" onPress={()=>router.push('/live-moderation')}/>
   <StudioAction icon="stats-chart-outline" label="Statisztika" onPress={()=>router.push('/stats')}/>
   <StudioAction icon="gift-outline" label="Ajándékok" onPress={()=>router.push('/gifts')}/>
   <StudioAction icon="stop-circle-outline" label="Befejezés" onPress={confirmStop} danger/>
  </ScrollView>}
  <TouchableOpacity onPress={()=>setControlsOpen(value=>!value)} accessibilityRole="button" accessibilityLabel={controlsOpen?'Vezérlők bezárása':'Vezérlők megnyitása'} style={{position:'absolute',right:controlsOpen?150:0,top:'47%',width:controlsOpen?28:42,height:66,borderTopLeftRadius:20,borderBottomLeftRadius:20,backgroundColor:'#142432F2',borderWidth:1,borderRightWidth:0,borderColor:'#95BCDE',alignItems:'center',justifyContent:'center',shadowColor:'#000000',shadowOpacity:.3,shadowRadius:12,elevation:9}}>
   <Ionicons name={controlsOpen?'chevron-forward':'chevron-back'} size={21} color="#E1ECF6"/>
   <Ionicons name="options-outline" size={13} color="#B5D0E8" style={{marginTop:3}}/>
  </TouchableOpacity>
  <View style={{position:'absolute',left:12,right:12,bottom:(Platform.OS==='ios'?25:17)+insets.bottom+keyboardHeight,backgroundColor:'#090A16E8',borderWidth:1,borderColor:'#78A3C877',borderRadius:25,padding:10}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
    <TextInput value={draft} onChangeText={setDraft} maxLength={300} placeholder="Üzenet a LIVE-chatbe…" placeholderTextColor="#A99AB8" returnKeyType="send" onSubmitEditing={sendMessage} style={{flex:1,minHeight:44,maxHeight:72,borderRadius:19,backgroundColor:'#FFFFFF12',borderWidth:1,borderColor:'#FFFFFF28',paddingHorizontal:14,color:'white',fontSize:12}}/>
    <TouchableOpacity onPress={sendMessage} disabled={sending||!draft.trim()} style={{width:45,height:45,borderRadius:23,backgroundColor:draft.trim()?'#4A8CC6':'#4B3C5B',alignItems:'center',justifyContent:'center'}}>
     {sending?<ActivityIndicator color="white"/>:<Ionicons name="send" size={18} color="white"/>}
    </TouchableOpacity>
   </View>
  </View>
 </View>;
}

export default function LiveStudio(){
 useAppTheme();
 const [title,setTitle]=useState('VORQYNE LIVE');
 const [category,setCategory]=useState('Közösség');
 const [loading,setLoading]=useState(false);
 const [connection,setConnection]=useState<Connection|null>(null);
 useEffect(()=>{if(!connection)return;const sub=BackHandler.addEventListener('hardwareBackPress',()=>{void stop();return true;});return()=>sub.remove();},[connection]);
 useEffect(()=>{
  if(!connection)return;
  AudioSession.startAudioSession().catch(error=>Alert.alert('Hangrendszer',error instanceof Error?error.message:'Nem sikerült elindítani a hangrendszert.'));
  return()=>{AudioSession.stopAudioSession().catch(error=>console.warn('Audio session stop:',error));};
 },[connection]);
 async function requestToken(action:'start'|'end'){
  const {data:auth}=await supabase.auth.getSession();
  if(!auth.session?.access_token)throw new Error('A LIVE indításához jelentkezz be.');
  const {data,error}=await supabase.functions.invoke('livekit-token',{body:{action,title,category,sessionId:connection?.sessionId}});
  if(error)throw error;if(data?.error)throw new Error(data.error);return data;
 }
 async function start(){
  if(loading||!title.trim())return;
  if(!canLiveOrPurchase(await loadAgeBand())){Alert.alert('18+ funkció',ADULT_ONLY_MESSAGE);return;}
  setLoading(true);
  try{const data=await requestToken('start');if(!data?.token||!data?.serverUrl||!data?.sessionId)throw new Error('A LiveKit nem adott vissza teljes kapcsolati adatokat.');setConnection(data as Connection);}
  catch(error){Alert.alert('Nem sikerült elindítani a LIVE-ot',error instanceof Error?error.message:'Ellenőrizd a LiveKit-beállításokat.');}
  finally{setLoading(false);}
 }
 async function stop(){
  if(!connection||loading)return;setLoading(true);
  try{await requestToken('end');setConnection(null);Alert.alert('VORQYNE LIVE','Az élő közvetítés lezárult.');}
  catch(error){Alert.alert('Leállítási hiba',error instanceof Error?error.message:'Nem sikerült lezárni.');}
  finally{setLoading(false);}
 }
 if(connection)return <SafeAreaView style={{flex:1,backgroundColor:'#04080B'}}><LiveKitRoom serverUrl={connection.serverUrl} token={connection.token} connect={true} audio={true} video={true} options={{adaptiveStream:true,dynacast:true}} onDisconnected={()=>{}}><CameraPreview session={connection} onStop={stop}/></LiveKitRoom></SafeAreaView>;
 const categories=['Közösség','Gaming','Zene','Beszélgetés','Oktatás','Sport','Q&A'];
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/live')} style={{height:46,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
  <View style={{marginTop:8,marginBottom:19}}>
   <Text style={{color:'#A8C7E3',fontSize:10,fontWeight:'900',letterSpacing:3}}>V O R Q Y N E  /  L I V E</Text>
   <Text style={{color:C.white,fontSize:29,fontWeight:'900',letterSpacing:-.8,marginTop:8}}>A te adásod. A te színpadod.</Text>
   <Text style={{color:C.muted,fontSize:13,lineHeight:20,marginTop:7}}>Állítsd be a közvetítést, majd lépj élő adásba.</Text>
  </View>
  <LinearGradient colors={['#1D3448','#17142C','#0C1020']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:24,borderWidth:1,borderColor:'#E2B44A',padding:17,marginBottom:14,overflow:'hidden'}}>
   <View style={{position:'absolute',right:-25,top:-36,width:150,height:150,borderRadius:75,backgroundColor:'#C9A24B22'}}/>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
    <View style={{backgroundColor:'#C6932C26',borderColor:'#C6932C88',borderWidth:1,borderRadius:20,paddingHorizontal:10,paddingVertical:6,flexDirection:'row',alignItems:'center',gap:6}}>
     <View style={{width:6,height:6,borderRadius:3,backgroundColor:C.live}}/><Text style={{color:'#F0D8A0',fontSize:9,fontWeight:'900',letterSpacing:1}}>LIVE STÚDIÓ</Text>
    </View><Ionicons name="radio" size={22} color="#C9DDEE"/>
   </View>
   <View style={{flexDirection:'row',alignItems:'center',gap:13,paddingVertical:18}}>
    <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} style={{width:68,height:68,borderRadius:22,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#F4E2B9'}}><Ionicons name="videocam" size={31} color="white"/></LinearGradient>
    <View style={{flex:1}}><Text style={{color:C.white,fontWeight:'900',fontSize:16}}>Kamera és mikrofon</Text><Text style={{color:C.muted,fontSize:11,marginTop:5,lineHeight:17}}>A LiveKit a közvetítés indításakor kapcsolja be az eszközöket. Az élő felületen vezérelheted őket.</Text></View>
   </View>
   <View style={{flexDirection:'row',gap:8}}>
    {['Valós idejű videó','Élő chat','Ajándékértesítés'].map((label,i)=><View key={label} style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4,backgroundColor:C.panel2,borderRadius:12,paddingHorizontal:4,paddingVertical:9}}><Ionicons name={['videocam','chatbubble-ellipses','gift'][i] as any} size={13} color={['#00E5FF','#C9A24B','#F9C76B'][i]}/><Text style={{color:C.white,fontSize:8,fontWeight:'800'}}>{label}</Text></View>)}
   </View>
  </LinearGradient>
  <GlassCard>
   <Text style={{color:C.white,fontSize:16,fontWeight:'900',marginBottom:14}}>Közvetítés beállítása</Text>
   <Text style={{color:'#B6CCE0',fontSize:10,fontWeight:'900',letterSpacing:1,marginBottom:7}}>ADÁS CÍME</Text>
   <TextInput value={title} onChangeText={setTitle} maxLength={80} placeholder="Miről szól az adás?" placeholderTextColor={C.muted} style={{height:50,borderRadius:14,borderWidth:1,borderColor:C.line,backgroundColor:C.input,paddingHorizontal:13,color:C.white,marginBottom:14}}/>
   <Text style={{color:'#B6CCE0',fontSize:10,fontWeight:'900',letterSpacing:1,marginBottom:8}}>KATEGÓRIA</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:4}}>
    {categories.map(item=><TouchableOpacity key={item} onPress={()=>setCategory(item)} style={{paddingHorizontal:12,paddingVertical:8,borderRadius:18,marginRight:7,marginBottom:8,backgroundColor:category===item?'#356EA0':C.panel2,borderWidth:1,borderColor:category===item?'#F0DAA5':'#344A5E'}}><Text style={{color:category===item?'white':C.muted,fontSize:10,fontWeight:'800'}}>{item}</Text></TouchableOpacity>)}
   </View>
   <TouchableOpacity onPress={start} disabled={loading||!title.trim()} activeOpacity={.86} style={{height:56,borderRadius:18,overflow:'hidden',opacity:(loading||!title.trim())?.55:1,marginTop:7}}>
    <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} style={{flex:1,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}>{loading ? <ActivityIndicator color="white"/> : <><Ionicons name="radio" size={20} color="white"/><Text style={{color:'white',fontWeight:'900',letterSpacing:.6}}>ÉLŐ ADÁS INDÍTÁSA</Text></>}</LinearGradient>
   </TouchableOpacity>
  </GlassCard>
  <View style={{flexDirection:'row',alignItems:'flex-start',gap:10,padding:14,borderRadius:17,backgroundColor:C.panel,borderWidth:1,borderColor:'#34314F',marginBottom:20}}>
   <Ionicons name="lock-closed" size={19} color={C.cyan}/><View style={{flex:1}}><Text style={{color:C.white,fontWeight:'900',fontSize:12}}>Biztonságos közvetítés</Text><Text style={{color:C.muted,fontSize:10,lineHeight:16,marginTop:4}}>A LiveKit token szerveroldalon készül. A titkos kulcsok nem kerülnek a telefonra.</Text></View>
  </View>
 </Screen></SafeAreaView>;
}