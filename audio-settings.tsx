import React from 'react';
import { SafeAreaView, View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, StatusLine, SectionTitle } from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';

const layers=[
  {icon:'radio-outline',title:'Közvetítés hangja',detail:'A LIVE-adás fő hangrétege',accent:'#62DDF2',width:82},
  {icon:'gift-outline',title:'Ajándékhangok',detail:'Rövid, kiemelt hanghatások',accent:'#9FC2E1',width:58},
  {icon:'chatbubble-ellipses-outline',title:'Közösségi hangok',detail:'Rendszer- és interakciós hangjelzések',accent:'#CA9721',width:34},
];

export default function AudioSettings() {
  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
    <Screen>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:7,marginBottom:10}}>
        <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/audio')} style={{width:42,height:42,borderRadius:14,backgroundColor:C.panel2,borderWidth:1,borderColor:'#476580',alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="chevron-back" size={22} color={C.white}/>
        </TouchableOpacity>
        <Text style={{color:'#A8C7E3',fontSize:9,fontWeight:'900',letterSpacing:2.4}}>VORQYNE / LIVE AUDIO</Text>
      </View>
      <H title="Hangélmény-központ." sub="A közvetítés, az ajándékok és a közösségi hangjelzések egységes hangkoncepciója."/>
      <LinearGradient colors={['#1B3750','#1C1931','#101526']} style={{borderRadius:27,borderWidth:1,borderColor:'#C9A24B99',padding:19,marginBottom:19,overflow:'hidden'}}>
        <View style={{position:'absolute',right:-35,top:-60,width:170,height:170,borderRadius:85,backgroundColor:'#C9A24B22'}}/>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <Ionicons name="pulse-outline" size={17} color={C.cyan}/>
          <Text style={{color:C.cyan,fontSize:9,fontWeight:'900',letterSpacing:2}}>AUDIO ROUTING / PREVIEW</Text>
        </View>
        <Text style={{color:C.white,fontSize:20,fontWeight:'900',marginTop:12}}>Három réteg. Egy hangélmény.</Text>
        <Text style={{color:'#C8BEDA',fontSize:11,lineHeight:17,marginTop:5}}>A tervezett hangútvonal áttekintése.</Text>
        <View style={{flexDirection:'row',alignItems:'flex-end',height:54,gap:5,marginTop:16}}>
          {[18,28,21,40,26,48,33,43,22,37,48,27,39,19,32,44,25,36,17,28].map((h,i)=><View key={i} style={{flex:1,height:h,borderRadius:3,backgroundColor:i%3===0?C.cyan:'#C9A24B',opacity:.8}}/>)}
        </View>
      </LinearGradient>
      <SectionTitle title="Hangútvonalak"/>
      {layers.map(layer=><GlassCard key={layer.title} style={{padding:15}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:11}}>
          <View style={{width:42,height:42,borderRadius:14,backgroundColor:layer.accent+'22',borderWidth:1,borderColor:layer.accent+'66',alignItems:'center',justifyContent:'center'}}>
            <Ionicons name={layer.icon as any} size={21} color={layer.accent}/>
          </View>
          <View style={{flex:1}}>
            <Text style={{color:C.white,fontSize:13,fontWeight:'900'}}>{layer.title}</Text>
            <Text style={{color:C.muted,fontSize:10,marginTop:3}}>{layer.detail}</Text>
          </View>
          <View style={{paddingHorizontal:9,paddingVertical:6,borderRadius:10,backgroundColor:'#FFFFFF0D',borderWidth:1,borderColor:'#FFFFFF18'}}>
            <Text style={{color:layer.accent,fontSize:8,fontWeight:'900',letterSpacing:1}}>TERV</Text>
          </View>
        </View>
        <View style={{height:6,borderRadius:4,backgroundColor:'#FFFFFF12',marginTop:14,overflow:'hidden'}}>
          <View style={{width:`${layer.width}%`,height:6,borderRadius:4,backgroundColor:layer.accent}}/>
        </View>
      </GlassCard>)}
      <GlassCard style={{padding:16}}>
        <Text style={{color:C.white,fontSize:14,fontWeight:'900'}}>Ajándékhang-prioritás</Text>
        <Text style={{color:C.muted,fontSize:11,lineHeight:18,marginTop:6}}>A kívánt viselkedés szerint az ajándék rövid időre előtérbe kerül, a stream hangja pedig finoman halkul, majd visszaáll.</Text>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:14}}>
          <Text style={{color:C.muted,fontSize:9,fontWeight:'900',letterSpacing:1}}>HANGERŐ-ÁTADÁS</Text>
          <Text style={{color:C.cyan,fontSize:9,fontWeight:'900'}}>RÖVID ÁTMENET</Text>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',gap:5,marginTop:9}}>
          {[1,2,3,4,5,6,7,8,9,10,11,12].map(i=><View key={i} style={{flex:1,height:i<4?5:i<9?9:5,borderRadius:3,backgroundColor:i<4?'#5B4B76':i<9?'#C9A24B':C.cyan}}/>)}
        </View>
      </GlassCard>
      <StatusLine label="Natív hangkeverő szükséges" detail="Ez a képernyő a végleges megjelenést és a tervezett hangútvonalat mutatja. A tényleges stream-ducking és ajándékhang-keverés natív audio-mixer integráció után működik." icon="information-circle-outline" tone="warning"/>
      <TouchableOpacity onPress={()=>router.push('/live')} activeOpacity={.85} style={{marginTop:14,borderRadius:17,overflow:'hidden'}}>
        <LinearGradient colors={['#5F99CC','#3F85C2']} style={{minHeight:52,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8}}>
          <Ionicons name="radio-outline" size={18} color="white"/>
          <Text style={{color:C.white,fontSize:11,fontWeight:'900',letterSpacing:.8}}>VISSZA A LIVE FELÜLETRE</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Screen>
    <PrimaryNav/>
  </SafeAreaView>;
}
