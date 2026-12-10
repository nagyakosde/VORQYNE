import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
export function BrandMark({size=54}:{size?:number}) {
 return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
  <View style={{position:'absolute',width:size*.98,height:size*.98,borderRadius:size*.24,backgroundColor:'#A855F722',shadowColor:'#C026D3',shadowOpacity:.8,shadowRadius:size*.3,elevation:10}}/>
  <LinearGradient colors={['#F1D5FF','#C77DFF','#8B35F2','#3DDCF4']} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:size*.84,height:size*.84,alignItems:'center',justifyContent:'center',borderRadius:size*.2,borderWidth:1,borderColor:'#FFFFFF88'}}>
   <Text style={{fontSize:size*.68,fontWeight:'900',fontStyle:'italic',color:'#FFFFFF',textShadowColor:'#6D28D9',textShadowRadius:13,marginTop:-size*.04}}>V</Text>
  </LinearGradient>
 </View>;
}
export function Wordmark({small=false}:{small?:boolean}) {
 return <View>
  <Text style={{color:C.white,fontSize:small?20:35,fontWeight:'900',letterSpacing:small?2.2:4.5,textShadowColor:'#A855F7',textShadowRadius:small?7:13}}>VORQYNE<Text style={{fontSize:small?8:11}}>™</Text></Text>
  {!small&&<Text style={{color:'#B8A7D1',fontSize:10,letterSpacing:2.4,marginTop:5}}>CREATE. CONNECT. INSPIRE.</Text>}
 </View>;
}

export function CoinMark({size=24}:{size?:number}) {
  return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
    <LinearGradient colors={['#FFF0A8','#F6BD43','#B97718']} start={{x:0,y:0}} end={{x:1,y:1}}
      style={{width:size*.78,height:size*.78,borderRadius:size*.2,transform:[{rotate:'45deg'}],
        borderWidth:1.4,borderColor:'#FFE7A3',shadowColor:'#D99B2B',shadowOpacity:.5,
        shadowRadius:size*.22,shadowOffset:{width:0,height:1},elevation:4}} />
    <Text style={{position:'absolute',color:'#542B16',fontSize:size*.62,fontWeight:'900',
      fontStyle:'italic',lineHeight:size*.75,textShadowColor:'#FFF0A8',textShadowRadius:2}}>V</Text>
  </View>;
}
