import React from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Share, Alert, StatusBar } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
import { BrandMark } from './Brand';
import { vorqyneMovie, vorqyneMovie2 } from '@/components/PremiumArtwork';
import { vorqyneMovie3 } from '@/components/VorqyneMovie3';
import { vorqyneMovie4 } from '@/components/VorqyneMovie4';
import { ownerMovieIndexFromSource } from '@/lib/ownerVideos';
const movieAssets = [vorqyneMovie, vorqyneMovie2, vorqyneMovie3, vorqyneMovie4];

export default function VideoPlayerScreen() {
  const { url, caption } = useLocalSearchParams<{ url?: string; caption?: string }>();
  const ownerMovieIndex = ownerMovieIndexFromSource(null, url);
  const source = ownerMovieIndex !== null ? movieAssets[ownerMovieIndex] : url || '';
  const player = useVideoPlayer(source as any, instance => { if (url) instance.play(); });

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  }

  async function share() {
    try {
      await Share.share({ message: caption || 'Nézd meg ezt a VORQYNE-videót!' });
    } catch {
      Alert.alert('Megosztás', 'A megosztás most nem sikerült.');
    }
  }

  if (!url) {
    return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content"/>
      <LinearGradient colors={['#211633','#101426','#070A14']} style={{flex:1,alignItems:'center',justifyContent:'center',padding:28}}>
        <BrandMark size={76}/>
        <Text style={{color:C.white,fontSize:21,fontWeight:'900',marginTop:20}}>A videó nem található</Text>
        <Text style={{color:C.muted,fontSize:12,lineHeight:19,textAlign:'center',marginTop:8}}>A megnyitott videóhoz nem érkezett érvényes médiahivatkozás.</Text>
        <TouchableOpacity onPress={goBack} activeOpacity={.85} style={{marginTop:22,paddingHorizontal:24,paddingVertical:13,borderRadius:15,backgroundColor:'#7139C7',borderWidth:1,borderColor:'#D8B4FE88'}}>
          <Text style={{color:'white',fontWeight:'900',fontSize:11,letterSpacing:.7}}>VISSZA A VORQYNE-BA</Text>
        </TouchableOpacity>
      </LinearGradient>
    </SafeAreaView>;
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: '#03040A' }}>
    <StatusBar hidden/>
    <View style={{ flex: 1, backgroundColor: '#03040A' }}>
      <VideoView player={player} style={{ position:'absolute',top:0,left:0,right:0,bottom:0 }} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} allowsPictureInPicture/>
      <LinearGradient pointerEvents="none" colors={['#050711D9','#05071100']} style={{position:'absolute',top:0,left:0,right:0,height:136}}/>
      <LinearGradient pointerEvents="none" colors={['#05071100','#050711E8']} style={{position:'absolute',bottom:0,left:0,right:0,height:190}}/>
      <View style={{position:'absolute',top:12,left:16,right:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <TouchableOpacity onPress={goBack} activeOpacity={.82} accessibilityRole="button" style={{width:43,height:43,borderRadius:15,backgroundColor:'#101426CC',borderWidth:1,borderColor:'#C084FC88',alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="chevron-back" size={23} color="white"/>
        </TouchableOpacity>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <BrandMark size={27}/>
          <Text style={{color:'white',fontSize:12,fontWeight:'900',letterSpacing:2,textShadowColor:'#A855F7',textShadowRadius:10}}>VORQYNE</Text>
        </View>
        <TouchableOpacity onPress={share} activeOpacity={.82} accessibilityRole="button" style={{width:43,height:43,borderRadius:15,backgroundColor:'#101426CC',borderWidth:1,borderColor:'#C084FC88',alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="share-social-outline" size={20} color="white"/>
        </TouchableOpacity>
      </View>
      <View pointerEvents="none" style={{position:'absolute',left:19,right:19,bottom:23}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:7,marginBottom:8}}>
          <View style={{width:6,height:6,borderRadius:3,backgroundColor:C.cyan}}/>
          <Text style={{color:'#D8B4FE',fontSize:9,fontWeight:'900',letterSpacing:2}}>VORQYNE / VIDEO</Text>
        </View>
        {!!caption&&<Text numberOfLines={3} style={{color:'white',fontSize:14,fontWeight:'700',lineHeight:20,textShadowColor:'#000000',textShadowRadius:7}}>{caption}</Text>}
      </View>
    </View>
  </SafeAreaView>;
}
