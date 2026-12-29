import {useTr} from '@/lib/i18n/translations';
import React, { useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ActivityIndicator, Alert, StatusBar } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { C } from '@/lib/theme';

export default function CameraScreen() { const tr=useTr();
  const [busy,setBusy] = useState(false);
  async function record() {
    if (busy) return;
    setBusy(true);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Kameraengedély szükséges',tr("A videó rögzítéséhez engedélyezd a kamera használatát a telefon beállításaiban."));
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes:['videos'], videoMaxDuration:180, quality:1 });
      if (!result.canceled && result.assets?.[0]) {
        router.replace({ pathname:'/publish', params:{ assetUri:result.assets[0].uri, mediaType:'video', assetCount:'1' } });
      }
    } catch (e) {
      Alert.alert('Kamera hiba',e instanceof Error?e.message:'Nem sikerült megnyitni a kamerát.');
    } finally { setBusy(false); }
  }
  async function choose() {
    if (busy) return;
    setBusy(true);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Galériaengedély szükséges',tr("A videó kiválasztásához engedélyezd a galéria elérését."));
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes:['videos'], quality:1 });
      if (!result.canceled && result.assets?.[0]) {
        router.replace({ pathname:'/publish', params:{ assetUri:result.assets[0].uri, mediaType:'video', assetCount:'1' } });
      }
    } catch (e) {
      Alert.alert('Galéria hiba',e instanceof Error?e.message:'Nem sikerült megnyitni a galériát.');
    } finally { setBusy(false); }
  }
  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
    <StatusBar hidden />
    <View style={{flex:1,paddingHorizontal:20,paddingTop:10,paddingBottom:24}}>
      <TouchableOpacity onPress={()=>router.back()} style={{height:48,flexDirection:'row',alignItems:'center',gap:8}}>
        <Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text>
      </TouchableOpacity>
      <View style={{marginTop:26,marginBottom:22}}>
        <Text style={{color:C.purple,fontSize:10,fontWeight:'900',letterSpacing:3}}>VORQYNE STUDIO / CAMERA</Text>
        <Text style={{color:C.white,fontSize:30,fontWeight:'900',letterSpacing:-.8,marginTop:9}}>{tr("Rögzítsd a pillanatot.")}</Text>
        <Text style={{color:C.muted,fontSize:14,lineHeight:21,marginTop:7}}>{tr("Készíts legfeljebb 3 perces videót, vagy válassz egy korábban rögzített felvételt.")}</Text>
      </View>
      <LinearGradient colors={['#1A3750','#17152D','#0D1222']} style={{flex:1,minHeight:260,borderRadius:28,borderWidth:1,borderColor:'#6CA2D177',alignItems:'center',justifyContent:'center',padding:24,overflow:'hidden'}}>
        <View style={{position:'absolute',top:-70,right:-50,width:220,height:220,borderRadius:110,backgroundColor:'#C9A24B22'}}/>
        <View style={{width:110,height:110,borderRadius:36,borderWidth:1,borderColor:'#C5DAED88',backgroundColor:'#C9A24B22',alignItems:'center',justifyContent:'center'}}>
          <LinearGradient colors={['#3A414D','#23272F','#12161D']} style={{width:82,height:82,borderRadius:28,alignItems:'center',justifyContent:'center'}}>
            <Ionicons name="videocam" size={42} color="white"/>
          </LinearGradient>
        </View>
        <Text style={{color:C.white,fontSize:19,fontWeight:'900',marginTop:22}}>VORQYNE Capture</Text>
        <Text style={{color:'#C7BED8',fontSize:12,textAlign:'center',lineHeight:19,marginTop:7}}>{tr("A kamera csak a rögzítés indításakor aktiválódik. A felvételt közzététel előtt még ellenőrizheted.")}</Text>
        <View style={{flexDirection:'row',gap:8,marginTop:18}}>
          <View style={{paddingHorizontal:11,paddingVertical:7,borderRadius:12,backgroundColor:'#FFFFFF0D',borderWidth:1,borderColor:'#FFFFFF1C'}}><Text style={{color:'#C5DAED',fontSize:10,fontWeight:'800'}}>MAX. 180 MP</Text></View>
          <View style={{paddingHorizontal:11,paddingVertical:7,borderRadius:12,backgroundColor:'#FFFFFF0D',borderWidth:1,borderColor:'#FFFFFF1C'}}><Text style={{color:C.cyan,fontSize:10,fontWeight:'800'}}>{tr("GALÉRIA / KAMERA")}</Text></View>
        </View>
      </LinearGradient>
      <TouchableOpacity onPress={record} disabled={busy} activeOpacity={.86} style={{height:58,borderRadius:18,overflow:'hidden',marginTop:18,opacity:busy ? 0.65 : 1}}>
        <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} style={{flex:1,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:10}}>
          {busy?<ActivityIndicator color="white"/>:<Ionicons name="radio-button-on" size={22} color="white"/>}
          <Text style={{color:'white',fontWeight:'900',letterSpacing:.7}}>{tr("VIDEÓ RÖGZÍTÉSE")}</Text>
        </LinearGradient>
      </TouchableOpacity>
      <TouchableOpacity onPress={choose} disabled={busy} style={{height:54,borderRadius:18,borderWidth:1,borderColor:'#54799A',backgroundColor:C.panel2,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:9,marginTop:10}}>
        <Ionicons name="images-outline" size={20} color={C.cyan}/><Text style={{color:C.white,fontWeight:'800'}}>{tr("Választás a galériából")}</Text>
      </TouchableOpacity>
    </View>
  </SafeAreaView>;
}
