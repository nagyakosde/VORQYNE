import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Image, Alert, ActivityIndicator, StatusBar } from 'react-native';
import { router } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { C } from '@/lib/theme';

export default function MediaStudio() {
  const [asset,setAsset] = useState<ImagePicker.ImagePickerAsset|null>(null);
  const [busy,setBusy] = useState(false);
  const player = useVideoPlayer(asset?.type === 'video' ? asset.uri : '', p => { p.loop=true; });
  useEffect(()=>{ if(asset?.type==='video'){ try{player.replace(asset.uri);player.pause();}catch{} } },[asset?.uri,asset?.type]);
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
  function continueToPublish(){
    if(!asset)return;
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
      <View style={{flex:1,minHeight:260,borderRadius:24,borderWidth:1,borderColor:'#7956A4',backgroundColor:'#101426',overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
        {asset ? (asset.type==='image'
          ? <Image source={{uri:asset.uri}} resizeMode="contain" style={{width:'100%',height:'100%'}}/>
          : <VideoView player={player} contentFit="contain" nativeControls style={{width:'100%',height:'100%'}}/>)
          : <><LinearGradient colors={['#321A50','#111426']} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/><View style={{width:86,height:86,borderRadius:28,backgroundColor:'#A855F733',borderWidth:1,borderColor:'#D8B4FE88',alignItems:'center',justifyContent:'center'}}><Ionicons name="film-outline" size={40} color="#D8B4FE"/></View><Text style={{color:C.white,fontSize:16,fontWeight:'900',marginTop:16}}>A vászon készen áll</Text><Text style={{color:C.muted,fontSize:11,marginTop:6}}>A kiválasztott média itt jelenik meg.</Text></>)}
      </View>
      <View style={{flexDirection:'row',gap:10,marginTop:15}}>
        <TouchableOpacity onPress={()=>choose('video')} disabled={busy} style={{flex:1,minHeight:54,borderRadius:16,backgroundColor:'#19142B',borderWidth:1,borderColor:'#8C5BC0',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7}}><Ionicons name="videocam-outline" size={19} color={C.cyan}/><Text style={{color:C.white,fontWeight:'800',fontSize:12}}>Videó választása</Text></TouchableOpacity>
        <TouchableOpacity onPress={()=>choose('image')} disabled={busy} style={{flex:1,minHeight:54,borderRadius:16,backgroundColor:'#19142B',borderWidth:1,borderColor:'#8C5BC0',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7}}><Ionicons name="image-outline" size={19} color={C.purple}/><Text style={{color:C.white,fontWeight:'800',fontSize:12}}>Fotó választása</Text></TouchableOpacity>
      </View>
      {busy&&<ActivityIndicator color={C.purple} style={{marginTop:12}}/>}
      <TouchableOpacity onPress={continueToPublish} disabled={!asset||busy} style={{marginTop:12,borderRadius:17,overflow:'hidden',opacity: asset && !busy ? 1 : 0.45}}>
        <LinearGradient colors={['#D957BC','#7B35EA']} style={{height:56,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9}}><Ionicons name="arrow-forward-circle" size={21} color="white"/><Text style={{color:'white',fontWeight:'900',letterSpacing:.5}}>TOVÁBB A KÖZZÉTÉTELHEZ</Text></LinearGradient>
      </TouchableOpacity>
      <Text style={{color:'#8E879E',fontSize:10,lineHeight:15,textAlign:'center',marginTop:9}}>A közzététel következő lépésében megadhatod a leírást és a láthatóságot. A videóvágás és a videófilterek külön fejlesztési feladatok.</Text>
    </View>
  </SafeAreaView>;
}
