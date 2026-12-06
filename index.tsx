import React from 'react';
import { View, Text, SafeAreaView, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { GlowButton, GlassCard, Field } from '@/components/PremiumUI';
export default function Welcome(){
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><LinearGradient colors={['#11182B','#090D18','#17102A']} style={{flex:1,padding:22,justifyContent:'center'}}>
  <View style={{alignItems:'center',marginBottom:34}}><BrandMark size={104}/><View style={{marginTop:17}}><Wordmark/></View><Text style={{color:C.muted,textAlign:'center',marginTop:15,fontSize:13}}>A következő generációs közösségi platform</Text><Text style={{color:C.purple,fontSize:11,fontWeight:'800',letterSpacing:2,marginTop:6}}>VIDEÓ · LIVE · ALKOTÓK · KÖZÖSSÉG</Text></View>
  <GlassCard><Text style={{fontSize:23,fontWeight:'900',color:C.white,marginBottom:4}}>Üdvözlünk!</Text><Text style={{color:C.muted,marginBottom:17}}>Lépj be a VORQYNE világába.</Text><Field placeholder="E-mail cím"/><Field placeholder="Jelszó" secure/><GlowButton title="BEJELENTKEZÉS" icon="log-in" onPress={()=>Alert.alert('Bejelentkezés','A hitelesítés backend-kapcsolatot igényel.')}/><GlowButton title="FIÓK LÉTREHOZÁSA" icon="person-add" secondary onPress={()=>router.push('/register')}/><Text onPress={()=>router.push('/home')} style={{color:C.cyan,textAlign:'center',padding:15,fontWeight:'800'}}>DEMÓ MEGTEKINTÉSE</Text></GlassCard>
 </LinearGradient></SafeAreaView>;
}
