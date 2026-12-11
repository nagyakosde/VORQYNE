import React,{useEffect,useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,ActivityIndicator,Alert} from 'react-native';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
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
  <View style={{marginTop:8,marginBottom:19}}>
   <Text style={{color:'#C78CFF',fontSize:10,fontWeight:'900',letterSpacing:3}}>V O R Q Y N E  /  L I V E</Text>
   <Text style={{color:C.white,fontSize:29,fontWeight:'900',letterSpacing:-.8,marginTop:8}}>A te adásod. A te színpadod.</Text>
   <Text style={{color:C.muted,fontSize:13,lineHeight:20,marginTop:7}}>Készülj fel, majd kapcsolódj a közösségedhez élőben.</Text>
  </View>
  <LinearGradient colors={['#351B56','#17142C','#0C1020']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:24,borderWidth:1,borderColor:'#9B5BDA',padding:18,marginBottom:14,overflow:'hidden'}}>
   <View style={{position:'absolute',right:-25,top:-36,width:150,height:150,borderRadius:75,backgroundColor:'#A855F722'}}/>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
    <View style={{backgroundColor:'#FF3D7826',borderColor:'#FF3D7888',borderWidth:1,borderRadius:20,paddingHorizontal:10,paddingVertical:6,flexDirection:'row',alignItems:'center',gap:6}}>
     <View style={{width:6,height:6,borderRadius:3,backgroundColor:C.live}}/><Text style={{color:'#FF91B2',fontSize:9,fontWeight:'900',letterSpacing:1}}>LIVE STÚDIÓ</Text>
    </View>
    <Ionicons name="radio" size={22} color="#E6B8FF"/>
   </View>
   <View style={{alignItems:'center',paddingVertical:20}}>
    <View style={{width:76,height:76,borderRadius:25,backgroundColor:'#FFFFFF12',borderWidth:1,borderColor:'#D8B4FE88',alignItems:'center',justifyContent:'center'}}>
     <LinearGradient colors={['#E879F9','#7C3AED','#22D3EE']} style={{width:58,height:58,borderRadius:19,alignItems:'center',justifyContent:'center'}}>
      <Ionicons name="videocam" size={30} color="white"/>
     </LinearGradient>
    </View>
    <Text style={{color:C.white,fontWeight:'900',fontSize:17,marginTop:13}}>A kamera készen áll</Text>
    <Text style={{color:'#C9B9DC',fontSize:11,marginTop:5,textAlign:'center'}}>A kamera és a mikrofon az adás indításakor aktiválódik.</Text>
   </View>
   <View style={{flexDirection:'row',justifyContent:'center',gap:9}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#0A0D1D88',borderRadius:12,paddingHorizontal:11,paddingVertical:8}}><Ionicons name="shield-checkmark" size={14} color={C.green}/><Text style={{color:'#D8D0E6',fontSize:10,fontWeight:'700'}}>Tokenvédelem</Text></View>
    <View style={{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#0A0D1D88',borderRadius:12,paddingHorizontal:11,paddingVertical:8}}><Ionicons name="wifi" size={14} color={C.cyan}/><Text style={{color:'#D8D0E6',fontSize:10,fontWeight:'700'}}>LiveKit kapcsolat</Text></View>
   </View>
  </LinearGradient>
  <View style={{backgroundColor:'#101426',borderWidth:1,borderColor:'#51416F',borderRadius:22,padding:17,marginBottom:14}}>
   <Text style={{color:C.white,fontSize:16,fontWeight:'900',marginBottom:14}}>Közvetítés beállítása</Text>
   <Text style={{color:'#C8B6E0',fontSize:10,fontWeight:'900',letterSpacing:1,marginBottom:7}}>ADÁS CÍME</Text>
   <TextInput value={title} onChangeText={setTitle} maxLength={80} placeholder="Miről szól az adás?" placeholderTextColor={C.muted} style={{height:50,borderRadius:14,borderWidth:1,borderColor:C.line,backgroundColor:'#090D1B',paddingHorizontal:13,color:C.white,marginBottom:14}}/>
   <Text style={{color:'#C8B6E0',fontSize:10,fontWeight:'900',letterSpacing:1,marginBottom:8}}>KATEGÓRIA</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:11}}>
    {['Közösség','Gaming','Zene','Beszélgetés'].map(item=><TouchableOpacity key={item} onPress={()=>setCategory(item)} style={{paddingHorizontal:12,paddingVertical:8,borderRadius:18,marginRight:7,marginBottom:7,backgroundColor:category===item?'#6735A0':'#19172B',borderWidth:1,borderColor:category===item?'#C78CFF':'#40345E'}}><Text style={{color:category===item?C.white:C.muted,fontSize:10,fontWeight:'800'}}>{item}</Text></TouchableOpacity>)}
   </View>
   <TextInput value={category} onChangeText={setCategory} maxLength={40} placeholder="Egyedi kategória" placeholderTextColor={C.muted} style={{height:45,borderRadius:13,borderWidth:1,borderColor:C.line,backgroundColor:'#090D1B',paddingHorizontal:13,color:C.white,marginBottom:15,fontSize:12}}/>
   <TouchableOpacity onPress={start} disabled={loading||!title.trim()} activeOpacity={.86} style={{height:55,borderRadius:17,overflow:'hidden',opacity:(loading || !title.trim()) ? 0.55 : 1}}>
    <LinearGradient colors={['#E34EA8','#8B35F2']} style={{flex:1,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}>
     {loading?<ActivityIndicator color="white"/>:<Ionicons name="radio" size={20} color="white"/>}
     <Text style={{color:'white',fontWeight:'900',letterSpacing:.6}}>ÉLŐ ADÁS INDÍTÁSA</Text>
    </LinearGradient>
   </TouchableOpacity>
  </View>
  <View style={{flexDirection:'row',alignItems:'flex-start',gap:10,padding:14,borderRadius:17,backgroundColor:'#111629',borderWidth:1,borderColor:'#34314F'}}>
   <Ionicons name="lock-closed" size={19} color={C.cyan}/>
   <View style={{flex:1}}><Text style={{color:C.white,fontWeight:'900',fontSize:12}}>Biztonságos közvetítés</Text><Text style={{color:C.muted,fontSize:10,lineHeight:16,marginTop:4}}>A csatlakozási token szerveroldalon készül. A LiveKit titkos kulcsai nem kerülnek a telefonra.</Text></View>
  </View>
 </Screen></SafeAreaView>;
}
