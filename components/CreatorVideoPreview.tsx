import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { feedCreatorArtwork } from './PremiumArtwork';
export default function CreatorVideoPreview({onPress}:{onPress:()=>void}){
 return <TouchableOpacity onPress={onPress} activeOpacity={.9} accessibilityRole="button" accessibilityLabel="Alkotói videó előnézete" style={{width:238,height:300,alignSelf:'center',borderRadius:28,overflow:'hidden',borderWidth:1,borderColor:'#FFFFFF22',shadowColor:'#3879B2',shadowOpacity:.3,shadowRadius:20,elevation:12}}>
  <Image source={feedCreatorArtwork as any} resizeMode="cover" style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/>
  <View style={{position:'absolute',top:13,left:13,paddingHorizontal:10,paddingVertical:6,borderRadius:20,backgroundColor:'#080714B8'}}><Text style={{color:'white',fontSize:9,fontWeight:'900',letterSpacing:1.2}}>VORQYNE VIDEO</Text></View>
  <View style={{position:'absolute',top:126,alignSelf:'center',width:52,height:52,borderRadius:26,backgroundColor:'#0D1821B8',borderWidth:1,borderColor:'#FFFFFFB0',alignItems:'center',justifyContent:'center'}}><Ionicons name="play" size={25} color="white" style={{marginLeft:3}}/></View>
  <LinearGradient colors={['#08071500','#080715E8']} style={{position:'absolute',left:0,right:0,bottom:0,height:82,justifyContent:'flex-end',padding:14}}><Text style={{color:'white',fontWeight:'900',fontSize:13}}>@vorqyne.creator</Text><Text style={{color:'#D1E2F0',fontSize:10,marginTop:3}}>Új alkotók · Új történetek</Text></LinearGradient>
 </TouchableOpacity>;
}
