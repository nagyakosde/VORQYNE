import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { subscribeMiniLive, setMiniLive, MiniLive as MiniLiveType } from '@/lib/miniLive';
export default function MiniLive() {
  const [mini, setMini] = useState<MiniLiveType>(null);
  useEffect(() => subscribeMiniLive(setMini), []);
  if (!mini) return null;
  return <View style={{position:'absolute',right:12,bottom:96,width:168,height:96,borderRadius:18,backgroundColor:'#120A24F2',borderWidth:1,borderColor:'#E879F9',padding:10,zIndex:999,elevation:20}}>
    <TouchableOpacity onPress={() => { setMiniLive(null); router.push({pathname:'/live-viewer',params:{sessionId:mini.sessionId}}); }} style={{flex:1}}>
      <Text style={{color:'#FF4D7A',fontWeight:'900',fontSize:11}}>● LIVE</Text>
      <Text numberOfLines={1} style={{color:'white',fontWeight:'900',marginTop:6}}>{mini.host}</Text>
      <Text style={{color:'#CDBCE9',fontSize:11,marginTop:4}}>Koppints a nagyításhoz</Text>
    </TouchableOpacity>
    <TouchableOpacity accessibilityLabel="Mini LIVE bezárása" onPress={() => setMiniLive(null)} style={{position:'absolute',top:6,right:6,width:28,height:28,borderRadius:14,backgroundColor:'#FFFFFF22',alignItems:'center',justifyContent:'center'}}><Ionicons name="close" size={18} color="white"/></TouchableOpacity>
  </View>;
}
