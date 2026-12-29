import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Image, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { router } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { C } from '@/lib/theme';

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

export default function MediaStudio() {
  const [asset,setAsset] = useState<ImagePicker.ImagePickerAsset|null>(null);
  const [busy,setBusy] = useState(false);
  const [muted,setMuted] = useState(false);
  const [speedIndex,setSpeedIndex] = useState(1);
  const [playing,setPlaying] = useState(false);
  const player = useVideoPlayer(asset?.type === 'video' ? asset.uri : '', p => {
    p.loop = true;
    p.playbackRate = 1;
    p.muted = false;
  });

  useEffect(()=>{
    if(asset?.type==='video'){
      try {
        player.replace(asset.uri);
        player.pause();
        player.playbackRate = SPEEDS[speedIndex];
        player.muted = muted;
        setPlaying(false);
      } catch {
        Alert.alert('Videó előnézet','A kiválasztott videót nem sikerült betölteni.');
      }
    }
  },[asset?.uri,asset?.type,player]);

  useEffect(()=>{ player.playbackRate = SPEEDS[speedIndex]; },[speedIndex,player]);
  useEffect(()=>{ player.muted = muted; },[muted,player]);

  async function choose(type:'video'|'image') {
    if(busy)return;
    setBusy(true);
    try {
      const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
      if(!permission.granted){Alert.alert('Galériaengedély szükséges','A média kiválasztásához engedélyezd a galéria elérését.');return;}
      const result=await ImagePicker.launchImageLibraryAsync({
        mediaTypes:type==='video'?['videos']:['images'],
        allowsEditing:type==='image',
        aspect:[9,16],
        quality:1,
      });
      if(!result.canceled&&result.assets?.[0])setAsset(result.assets[0]);
    } catch(e) { Alert.alert('Média kiválasztása',e instanceof Error?e.message:'Nem sikerült megnyitni a galériát.'); }
    finally {setBusy(false);}
  }

  function togglePlayback(){
    if(asset?.type!=='video')return;
    if(playing){player.pause();setPlaying(false);}
    else{player.play();setPlaying(true);}
  }

  function continueToPublish(){
    if(!asset)return;
    if(asset.type==='video')player.pause();
    router.push({pathname:'/publish',params:{assetUri:asset.uri,mediaType:asset.type==='image'?'image':'video',assetCount:'1'}});
  }

  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
    <StatusBar hidden/>
    <View style={{flex:1,paddingHorizontal:19,paddingTop:8,paddingBottom:20}}>
      <TouchableOpacity onPress={()=>router.back()} style={{height:46,flexDirection:'row',alignItems:'center',gap:8}}><Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
      <View style={{marginTop:18,marginBottom:18}}>
        <Text style={{color:C.purple,fontSize:10,fontWeight:'900',letterSpacing:3}}>VORQYNE STUDIO / MEDIA</Text>
        <Text style={{color:C.white,fontSize:28,fontWeight:'900',marginTop:8}}>Készítsd elő a tartalmad.</Text>
        <Text style={{color:C.muted,fontSize:13,lineHeight:20,marginTop:6}}>Válassz videót vagy fotót. A fotót kivághatod, a videót ellenőrizheted közzététel előtt.</Text>
      </View>
      <View style={{flex:1,minHeight:230,borderRadius:24,borderWidth:1,borderColor:'#5680A4',backgroundColor:C.panel,overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
        {asset ? (asset.type==='image'
          ? <Image source={{uri:asset.uri}} resizeMode="contain" style={{width:'100%',height:'100%'}}/>
          : <><VideoView player={player} contentFit="contain" nativeControls={false} style={{width:'100%',height:'100%'}}/><TouchableOpacity onPress={togglePlayback} style={{position:'absolute',alignSelf:'center',width:58,height:58,borderRadius:29,backgroundColor:'#111F2BCC',borderWidth:1,borderColor:'#C5DAED',alignItems:'center',justifyContent:'center'}}><Ionicons name={playing?'pause':'play'} size={27} color="white"/></TouchableOpacity><View style={{position:'absolute',top:12,left:12,paddingHorizontal:10,paddingVertical:6,borderRadius:12,backgroundColor:'#111F2BCC'}}><Text style={{color:'#DFEBF5',fontSize:9,fontWeight:'900',letterSpacing:1}}>ELŐNÉZET</Text></View></>)
          : <><LinearGradient colors={['#1A3750','#111426']} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/><View style={{width:86,height:86,borderRadius:28,backgroundColor:'#C9A24B33',borderWidth:1,borderColor:'#C5DAED88',alignItems:'center',justifyContent:'center'}}><Ionicons name="film-outline" size={40} color="#C5DAED"/></View><Text style={{color:C.white,fontSize:16,fontWeight:'900',marginTop:16}}>A vászon készen áll</Text><Text style={{color:C.muted,fontSize:11,marginTop:6}}>A kiválasztott média itt jelenik meg.</Text></>}
      </View>
      {asset?.type==='video'&&<View style={{marginTop:10,padding:12,borderRadius:16,backgroundColor:C.panel2,borderWidth:1,borderColor:'#54799A'}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{color:C.white,fontSize:12,fontWeight:'800'}}>Lejátszási sebesség</Text>
          <TouchableOpacity onPress={()=>setMuted(value=>!value)} style={{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:10,paddingVertical:7,borderRadius:10,backgroundColor:'#FFFFFF0D'}}>
            <Ionicons name={muted?'volume-mute-outline':'volume-high-outline'} size={17} color={C.cyan}/>
            <Text style={{color:C.white,fontSize:11,fontWeight:'800'}}>{muted?'Némítva':'Eredeti hang'}</Text>
          </TouchableOpacity>
        </View>
        <View style={{flexDirection:'row',gap:7,marginTop:10}}>
          {SPEEDS.map((speed,index)=><TouchableOpacity key={speed} onPress={()=>setSpeedIndex(index)} style={{flex:1,height:34,borderRadius:10,alignItems:'center',justifyContent:'center',backgroundColor:speedIndex===index?'#468AC5':'#0E1222',borderWidth:1,borderColor:speedIndex===index?'#B9D3E9':'#343047'}}><Text style={{color:speedIndex===index?'white':C.muted,fontSize:11,fontWeight:'900'}}>{speed}×</Text></TouchableOpacity>)}
        </View>
      </View>}
      <View style={{flexDirection:'row',gap:10,marginTop:15}}>
        <TouchableOpacity onPress={()=>choose('video')} disabled={busy} style={{flex:1,minHeight:54,borderRadius:16,backgroundColor:'#14202B',borderWidth:1,borderColor:'#5B91C0',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7}}><Ionicons name="videocam-outline" size={19} color={C.cyan}/><Text style={{color:C.white,fontWeight:'800',fontSize:12}}>Videó választása</Text></TouchableOpacity>
        <TouchableOpacity onPress={()=>choose('image')} disabled={busy} style={{flex:1,minHeight:54,borderRadius:16,backgroundColor:'#14202B',borderWidth:1,borderColor:'#5B91C0',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7}}><Ionicons name="image-outline" size={19} color={C.purple}/><Text style={{color:C.white,fontWeight:'800',fontSize:12}}>Fotó választása</Text></TouchableOpacity>
      </View>
      {busy&&<ActivityIndicator color={C.purple} style={{marginTop:12}}/>}
      <TouchableOpacity onPress={continueToPublish} disabled={!asset||busy} style={{marginTop:12,borderRadius:17,overflow:'hidden',opacity: asset && !busy ? 1 : 0.45}}>
        <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} style={{height:56,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}><Ionicons name="arrow-forward-circle" size={21} color="white"/><Text style={{color:'white',fontWeight:'900',letterSpacing:.5}}>TOVÁBB A KÖZZÉTÉTELHEZ</Text></LinearGradient>
      </TouchableOpacity>
      <Text style={{color:'#8E879E',fontSize:10,lineHeight:15,textAlign:'center',marginTop:9}}>A közzététel következő lépésében megadhatod a leírást és a láthatóságot. A képkockavágás, videófilterek, effektek és zenesáv exportja még fejlesztés alatt áll.</Text>
    </View>
  </SafeAreaView>;
}
