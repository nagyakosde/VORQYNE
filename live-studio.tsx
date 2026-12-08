import React,{useEffect,useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,ActivityIndicator,Alert} from 'react-native';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {LiveKitRoom,VideoTrack,useTracks,useLocalParticipant,AudioSession} from '@livekit/react-native';
import {Track} from 'livekit-client';
import {C} from '@/lib/theme';
import {Screen,H,GlassCard} from '@/components/PremiumUI';
import {supabase} from './supabase';

type Connection={token:string;serverUrl:string;sessionId:string;roomName:string;canPublish:boolean};
function CameraPreview({onStop}:{onStop:()=>void}){
 const tracks=useTracks([Track.Source.Camera]);
 const {localParticipant}=useLocalParticipant();
 const [cameraOn,setCameraOn]=useState(true);
 const [micOn,setMicOn]=useState(true);
 const [busy,setBusy]=useState(false);
 async function toggleCamera(){setBusy(true);try{await localParticipant.setCameraEnabled(!cameraOn);setCameraOn(!cameraOn);}catch(e){Alert.alert('Kamera',e instanceof Error?e.message:'Nem sikerült váltani.');}finally{setBusy(false);}}
 async function toggleMic(){setBusy(true);try{await localParticipant.setMicrophoneEnabled(!micOn);setMicOn(!micOn);}catch(e){Alert.alert('Mikrofon',e instanceof Error?e.message:'Nem sikerült váltani.');}finally{setBusy(false);}}
 const cameraTrack=tracks.find(t=>t.participant.isLocal);
 return <View style={{flex:1,backgroundColor:'#050711'}}>
  {cameraTrack?<VideoTrack trackRef={cameraTrack} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/>:<View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Ionicons name="videocam-off" size={54} color={C.muted}/><Text style={{color:C.white,marginTop:10}}>Kamera előnézet</Text></View>}
  <View style={{position:'absolute',top:16,left:16,right:16,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><View style={{backgroundColor:'#E11D48',paddingHorizontal:12,paddingVertical:7,borderRadius:18}}><Text style={{color:'white',fontWeight:'900',fontSize:11}}>● ADÁSBAN</Text></View><TouchableOpacity onPress={onStop} style={{backgroundColor:'#991B1B',paddingHorizontal:15,paddingVertical:10,borderRadius:14}}><Text style={{color:'white',fontWeight:'900'}}>ADÁS LEÁLLÍTÁSA</Text></TouchableOpacity></View>
  <View style={{position:'absolute',bottom:26,left:0,right:0,flexDirection:'row',justifyContent:'center',gap:18}}>
   <TouchableOpacity onPress={toggleMic} disabled={busy} style={{width:58,height:58,borderRadius:29,backgroundColor:micOn?'#25233A':'#9F1239',alignItems:'center',justifyContent:'center'}}><Ionicons name={micOn?'mic':'mic-off'} size={25} color="white"/></TouchableOpacity>
   <TouchableOpacity onPress={toggleCamera} disabled={busy} style={{width:58,height:58,borderRadius:29,backgroundColor:cameraOn?'#25233A':'#9F1239',alignItems:'center',justifyContent:'center'}}><Ionicons name={cameraOn?'videocam':'videocam-off'} size={25} color="white"/></TouchableOpacity>
  </View>
 </View>;
}
export default function LiveStudio(){
 const [title,setTitle]=useState('VORQYNE LIVE');
 const [category,setCategory]=useState('Közösség');
 const [loading,setLoading]=useState(false);
 const [connection,setConnection]=useState<Connection|null>(null);
 const [audioReady,setAudioReady]=useState(false);
 useEffect(()=>{if(connection){AudioSession.startAudioSession().then(()=>setAudioReady(true)).catch(e=>Alert.alert('Hangrendszer',String(e)));return()=>{AudioSession.stopAudioSession();};}},[connection]);
 async function requestToken(action:'start'|'end'){
  const {data:auth}=await supabase.auth.getSession();
  if(!auth.session?.access_token)throw new Error('A LIVE indításához jelentkezz be.');
  const {data,error}=await supabase.functions.invoke('livekit-token',{body:{action,title,category,sessionId:connection?.sessionId}});
  if(error)throw error;
  if(data?.error)throw new Error(data.error);
  return data;
 }
 async function start(){if(loading)return;setLoading(true);try{const data=await requestToken('start');setConnection(data as Connection);}catch(e){Alert.alert('Nem sikerült elindítani a LIVE-ot',e instanceof Error?e.message:'Ellenőrizd a LiveKit-beállításokat.');}finally{setLoading(false);}}
 async function stop(){if(!connection)return;setLoading(true);try{await requestToken('end');setConnection(null);setAudioReady(false);Alert.alert('VORQYNE LIVE','Az élő közvetítés lezárult.');}catch(e){Alert.alert('Leállítási hiba',e instanceof Error?e.message:'Nem sikerült lezárni.');}finally{setLoading(false);}}
 if(connection)return <SafeAreaView style={{flex:1,backgroundColor:'#050711'}}><LiveKitRoom serverUrl={connection.serverUrl} token={connection.token} connect={true} audio={true} video={true} options={{adaptiveStream:true,dynacast:true}} onDisconnected={()=>{}}><CameraPreview onStop={stop}/></LiveKitRoom></SafeAreaView>;
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/live')} style={{height:46,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
  <H title="VORQYNE LIVE STÚDIÓ" sub="Indíts valódi kamerás és mikrofonos élő közvetítést."/>
  <GlassCard style={{padding:0,overflow:'hidden'}}>
   <View style={{height:190,backgroundColor:'#111827',alignItems:'center',justifyContent:'center'}}><View style={{width:76,height:76,borderRadius:24,backgroundColor:'#33205A',alignItems:'center',justifyContent:'center'}}><Ionicons name="videocam" size={38} color="#C4B5FD"/></View><Text style={{color:C.white,fontWeight:'900',fontSize:16,marginTop:13}}>A kamera készen áll</Text><Text style={{color:C.muted,fontSize:11,marginTop:5}}>Az előnézet az adás indításakor jelenik meg</Text></View>
   <View style={{padding:15}}>
    <Text style={{color:C.white,fontWeight:'800',marginBottom:7}}>Közvetítés címe</Text><TextInput value={title} onChangeText={setTitle} maxLength={80} placeholder="Miről szól az adás?" placeholderTextColor={C.muted} style={{height:49,borderRadius:13,borderWidth:1,borderColor:C.line,backgroundColor:'#0C1220',paddingHorizontal:13,color:C.white,marginBottom:14}}/>
    <Text style={{color:C.white,fontWeight:'800',marginBottom:7}}>Kategória</Text><TextInput value={category} onChangeText={setCategory} maxLength={40} placeholder="Közösség" placeholderTextColor={C.muted} style={{height:49,borderRadius:13,borderWidth:1,borderColor:C.line,backgroundColor:'#0C1220',paddingHorizontal:13,color:C.white,marginBottom:16}}/>
    <TouchableOpacity onPress={start} disabled={loading||!title.trim()} style={{height:54,borderRadius:16,backgroundColor:'#7139C7',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}>{loading?<ActivityIndicator color="white"/>:<Ionicons name="radio" size={20} color="white"/>}<Text style={{color:'white',fontWeight:'900'}}>ÉLŐ ADÁS INDÍTÁSA</Text></TouchableOpacity>
   </View>
  </GlassCard>
  <GlassCard><View style={{flexDirection:'row',gap:10,alignItems:'center'}}><Ionicons name="shield-checkmark" size={23} color="#A78BFA"/><View style={{flex:1}}><Text style={{color:C.white,fontWeight:'900'}}>Biztonságos közvetítés</Text><Text style={{color:C.muted,fontSize:11,lineHeight:17,marginTop:4}}>A csatlakozási token szerveroldalon készül. A LiveKit titkos kulcsai nem kerülnek a telefonra.</Text></View></View></GlassCard>
 </Screen></SafeAreaView>;
}
