import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';
export function BrandMark({size=54}:{size?:number}) {
 return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
  <LinearGradient colors={['#E6C7FF','#A78BFA','#8155ED','#42D9F5']} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:size*.82,height:size*.82,alignItems:'center',justifyContent:'center',borderRadius:size*.17,shadowColor:C.purple,shadowOpacity:.8,shadowRadius:15,elevation:9}}>
   <Text style={{fontSize:size*.68,fontWeight:'900',fontStyle:'italic',color:'#FFFFFF',textShadowColor:'#5B28D7',textShadowRadius:10,marginTop:-size*.04}}>V</Text>
  </LinearGradient>
 </View>;
}
export function Wordmark({small=false}:{small?:boolean}) { return <View><Text style={{color:C.white,fontSize:small?20:34,fontWeight:'900',letterSpacing:small?2:4}}>VORQYNE<Text style={{fontSize:small?8:11}}>™</Text></Text>{!small&&<Text style={{color:C.muted,fontSize:10,letterSpacing:2,marginTop:4}}>CREATE. CONNECT. INSPIRE.</Text>}</View>; }
