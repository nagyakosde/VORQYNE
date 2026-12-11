import React from 'react';
import { View, Text, SafeAreaView, StatusBar, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { GlowButton } from '@/components/PremiumUI';

const features = [
  { icon:'play-circle-outline', title:'Videók, amik megállítanak', sub:'Fedezz fel új történeteket.' },
  { icon:'radio-outline', title:'LIVE, valódi kapcsolat', sub:'Kapcsolódj alkotókhoz valós időben.' },
  { icon:'sparkles-outline', title:'Alkoss szabadon', sub:'Oszd meg a saját pillanataidat.' },
  { icon:'people-outline', title:'Találd meg a közösséged', sub:'Kövesd azokat, akik inspirálnak.' },
] as const;

export default function Welcome() {
  return <SafeAreaView style={{flex:1,backgroundColor:'#05030D'}}>
    <StatusBar hidden />
    <LinearGradient colors={['#17102B','#080713','#050610']} locations={[0,.52,1]} style={{flex:1,paddingHorizontal:24,paddingTop:24,paddingBottom:24}}>
      <View style={{position:'absolute',top:-80,right:-80,width:280,height:280,borderRadius:140,backgroundColor:'#9B4DFF1C'}}/>
      <View style={{position:'absolute',bottom:100,left:-100,width:260,height:260,borderRadius:130,backgroundColor:'#31CDEB12'}}/>
      <View style={{alignItems:'center',paddingTop:22}}>
        <BrandMark size={88}/>
        <View style={{marginTop:10}}><Wordmark/></View>
        <Text style={{color:'#E8DFF5',fontSize:15,fontWeight:'700',letterSpacing:2.1,marginTop:12}}>CREATE · CONNECT · INSPIRE</Text>
        <Text style={{color:C.white,fontSize:27,fontWeight:'900',textAlign:'center',letterSpacing:-.7,marginTop:19,lineHeight:34}}>A te világod.{ '\n' }A te történeted.</Text>
        <Text style={{color:'#B9B0CB',fontSize:13,textAlign:'center',lineHeight:20,marginTop:8,maxWidth:310}}>Fedezz fel új alkotókat, és kapcsolódj a közösségedhez.</Text>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,marginTop:15}}>
          {[0,1,2,3].map((dot)=><View key={dot} style={{width:dot===0?19:6,height:6,borderRadius:4,backgroundColor:dot===0?'#C78CFF':'#6D5B83'}}/>)}
        </View>
      </View>
      <View style={{marginTop:24,gap:10}}>
        {features.map((item,index)=><View key={item.title} style={{minHeight:62,borderRadius:17,borderWidth:1,borderColor:index===0?'#A56AE966':'#FFFFFF19',backgroundColor:'#FFFFFF08',paddingHorizontal:13,paddingVertical:10,flexDirection:'row',alignItems:'center'}}>
          <LinearGradient colors={index===1?['#FF5B91','#8B35F2']:['#A855F7','#4D75D8']} style={{width:39,height:39,borderRadius:13,alignItems:'center',justifyContent:'center',marginRight:12}}>
            <Ionicons name={item.icon as any} size={20} color="white"/>
          </LinearGradient>
          <View style={{flex:1}}><Text style={{color:C.white,fontSize:12,fontWeight:'900'}}>{item.title}</Text><Text style={{color:C.muted,fontSize:10,marginTop:3}}>{item.sub}</Text></View>
          <Ionicons name="chevron-forward" size={17} color="#A78BC8"/>
        </View>)}
      </View>
      <View style={{marginTop:'auto',paddingTop:20}}>
        <GlowButton title="FIÓK LÉTREHOZÁSA" icon="person-add-outline" onPress={()=>router.push('/register')}/>
        <TouchableOpacity onPress={()=>router.push('/login')} activeOpacity={.85} style={{minHeight:53,borderRadius:18,borderWidth:1,borderColor:'#72558F',backgroundColor:'#100D1C',alignItems:'center',justifyContent:'center',flexDirection:'row',marginTop:10}}>
          <Ionicons name="log-in-outline" size={18} color={C.cyan} style={{marginRight:8}}/>
          <Text style={{color:C.white,fontWeight:'900',fontSize:13,letterSpacing:.5}}>BEJELENTKEZÉS</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={()=>router.replace('/home')} style={{alignItems:'center',paddingTop:15,paddingBottom:5}}>
          <Text style={{color:'#BFA0E8',fontSize:11,fontWeight:'900',letterSpacing:1.2}}>DEMÓ MEGTEKINTÉSE</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  </SafeAreaView>;
}
