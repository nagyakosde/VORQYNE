import React from 'react';
import { SafeAreaView, View, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, StatusLine, SectionTitle } from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';

const waveform=[18,30,22,42,26,52,34,46,24,38,56,28,44,20,34,48,25,39,18,30,44,24,35,16];

function SoundAction({icon,title,detail,onPress,accent}:{icon:any,title:string,detail:string,onPress:()=>void,accent:string}) {
  return <TouchableOpacity onPress={onPress} activeOpacity={0.82} style={{width:'48%',minHeight:126,padding:14,borderRadius:20,backgroundColor:'#111628',borderWidth:1,borderColor:accent+'77',marginBottom:12}}>
    <LinearGradient colors={[accent+'2C','#111628']} style={{width:43,height:43,borderRadius:14,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:accent+'88'}}>
      <Ionicons name={icon} size={22} color={accent}/>
    </LinearGradient>
    <Text style={{color:C.white,fontSize:13,fontWeight:'900',marginTop:12}}>{title}</Text>
    <Text style={{color:C.muted,fontSize:10,lineHeight:15,marginTop:4}}>{detail}</Text>
    <Ionicons name="arrow-up-right-box" size={16} color={accent} style={{position:'absolute',right:13,top:15}}/>
  </TouchableOpacity>;
}

export default function AudioLibrary() {
  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
    <Screen>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:7,marginBottom:10}}>
        <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/home')} style={{width:42,height:42,borderRadius:14,backgroundColor:C.panel2,borderWidth:1,borderColor:'#476580',alignItems:'center',justifyContent:'center'}}>
          <Ionicons name="chevron-back" size={22} color={C.white}/>
        </TouchableOpacity>
        <View style={{alignItems:'flex-end'}}>
          <Text style={{color:'#A8C7E3',fontSize:9,fontWeight:'900',letterSpacing:2.4}}>VORQYNE / SOUND</Text>
          <Text style={{color:C.white,fontSize:12,fontWeight:'900',marginTop:3}}>HANGTÁR</Text>
        </View>
      </View>
      <H title="Találd meg a hangod." sub="Eredeti hangok, zenei inspirációk és alkotói hangélmények egy letisztult térben."/>
      <LinearGradient colors={['#20415E','#192836','#101526']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:27,borderWidth:1,borderColor:'#3879B299',padding:19,marginBottom:20,overflow:'hidden'}}>
        <View style={{position:'absolute',right:-45,top:-55,width:180,height:180,borderRadius:90,backgroundColor:'#3879B222'}}/>
        <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
          <View style={{width:8,height:8,borderRadius:4,backgroundColor:C.cyan}}/>
          <Text style={{color:'#C5DAED',fontSize:9,fontWeight:'900',letterSpacing:2}}>SOUND DISCOVERY</Text>
        </View>
        <Text style={{color:C.white,fontSize:21,fontWeight:'900',marginTop:12}}>A következő alkotásod hangja.</Text>
        <Text style={{color:'#C8BEDA',fontSize:11,lineHeight:17,marginTop:5}}>A hangkatalógus helye és vizuális előnézete.</Text>
        <View style={{height:74,flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:18,paddingHorizontal:3}}>
          {waveform.map((height,index)=><View key={index} style={{width:5,height,borderRadius:4,backgroundColor:index%4===0?'#62E6F4':'#9FC2E1',opacity:index%3===0?1:0.68}}/>)}
        </View>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:10}}>
          <Text style={{color:'#C5DAED',fontSize:9,fontWeight:'900',letterSpacing:1.3}}>VORQYNE AUDIO</Text>
          <Text style={{color:C.muted,fontSize:9}}>KATALÓGUS ELŐKÉSZÍTÉS ALATT</Text>
        </View>
      </LinearGradient>
      <SectionTitle title="Hangélmény"/>
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'}}>
        <SoundAction icon="compass-outline" title="Felfedezés" detail="Új hangok és alkotói inspirációk" onPress={()=>router.push('/explore')} accent="#62DDF2"/>
        <SoundAction icon="options-outline" title="Hangbeállítások" detail="LIVE-hang és ajándékhang útvonal" onPress={()=>router.push('/audio-settings')} accent="#9FC2E1"/>
        <SoundAction icon="videocam-outline" title="Új tartalom" detail="Hang használata egy új alkotáshoz" onPress={()=>router.push('/create')} accent="#CA9721"/>
        <SoundAction icon="radio-outline" title="LIVE közvetítések" detail="Lépj be az élő közösségbe" onPress={()=>router.push('/live')} accent="#FBBF24"/>
      </View>
      <GlassCard style={{padding:16}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
          <View style={{width:40,height:40,borderRadius:13,backgroundColor:'#3879B222',alignItems:'center',justifyContent:'center'}}>
            <Ionicons name="musical-notes-outline" size={21} color={C.purple}/>
          </View>
          <View style={{flex:1}}>
            <Text style={{color:C.white,fontSize:13,fontWeight:'900'}}>A hangkönyvtár készül</Text>
            <Text style={{color:C.muted,fontSize:10,lineHeight:15,marginTop:3}}>Nem jelenítünk meg kitalált zeneszámokat vagy nem licencelt előadókat.</Text>
          </View>
        </View>
      </GlassCard>
      <StatusLine label="Katalógus állapota" detail="A kereshető, lejátszható és licencelt hangkönyvtár külön szolgáltatás bekötése után aktiválható." icon="information-circle-outline" tone="warning"/>
    </Screen>
    <PrimaryNav/>
  </SafeAreaView>;
}
