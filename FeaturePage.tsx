import React from 'react';
import { SafeAreaView,View,Text,TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { Screen,GlassCard } from '@/components/PremiumUI';
import { BrandMark } from '@/components/Brand';

const shortcuts = [
 {title:'Kezdőlap',detail:'Videófolyam és követések',icon:'home-outline',route:'/home',accent:'#A78BFA'},
 {title:'Felfedezés',detail:'Alkotók és trendek',icon:'compass-outline',route:'/explore',accent:'#52DDF3'},
 {title:'Létrehozás',detail:'Új tartalom készítése',icon:'add-circle-outline',route:'/create',accent:'#D879F9'},
 {title:'LIVE',detail:'Élő közvetítések',icon:'radio-outline',route:'/live',accent:'#FF6B9D'},
 {title:'Profil',detail:'Saját adatlap és alkotói eszközök',icon:'person-circle-outline',route:'/profile',accent:'#A78BFA'},
 {title:'Beállítások',detail:'Fiók és alkalmazás',icon:'settings-outline',route:'/settings',accent:'#52DDF3'},
];

export function FeaturePage({title,subtitle='VORQYNE prémium funkció',icon='sparkles'}:{title:string,subtitle?:string,icon?:any}) {
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <Screen>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:8,marginBottom:18}}>
    <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/home')} style={{width:43,height:43,borderRadius:15,backgroundColor:'#17152B',borderWidth:1,borderColor:'#614780',alignItems:'center',justifyContent:'center'}}><Ionicons name="chevron-back" size={23} color={C.white}/></TouchableOpacity>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}><BrandMark size={26}/><Text style={{color:C.white,fontSize:12,fontWeight:'900',letterSpacing:2}}>VORQYNE</Text></View>
    <TouchableOpacity onPress={()=>router.push('/settings')} style={{width:43,height:43,borderRadius:15,backgroundColor:'#17152B',borderWidth:1,borderColor:'#614780',alignItems:'center',justifyContent:'center'}}><Ionicons name="settings-outline" size={20} color={C.muted}/></TouchableOpacity>
   </View>
   <LinearGradient colors={['#40205E','#211936','#101526']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:28,borderWidth:1,borderColor:'#A855F799',padding:22,marginBottom:20,overflow:'hidden'}}>
    <LinearGradient pointerEvents="none" colors={['#D8B4FE20','#FFFFFF00']} style={{position:'absolute',top:0,left:0,right:0,height:150}}/>
    <View style={{width:76,height:76,borderRadius:25,backgroundColor:'#9D4EDD33',borderWidth:1,borderColor:'#D8B4FE99',alignItems:'center',justifyContent:'center',shadowColor:'#A855F7',shadowOpacity:.45,shadowRadius:18,elevation:5}}>
     <Ionicons name={icon} size={36} color="#D8B4FE"/>
    </View>
    <Text style={{color:C.purple,fontSize:9,fontWeight:'900',letterSpacing:2.6,marginTop:19}}>VORQYNE / YOUR SPACE</Text>
    <Text style={{color:C.white,fontSize:27,fontWeight:'900',letterSpacing:-.7,marginTop:7}}>{title}</Text>
    <Text style={{color:'#D2C6E8',fontSize:13,marginTop:8,lineHeight:20}}>{subtitle}</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:19,paddingTop:14,borderTopWidth:1,borderTopColor:'#FFFFFF20'}}>
     <View style={{width:7,height:7,borderRadius:4,backgroundColor:C.cyan}}/>
     <Text style={{color:C.cyan,fontSize:9,fontWeight:'900',letterSpacing:1.8}}>VORQYNE PREMIUM EXPERIENCE</Text>
    </View>
   </LinearGradient>
   <View style={{marginBottom:12}}>
    <Text style={{color:C.white,fontSize:19,fontWeight:'900'}}>Ugorj másik részre</Text>
    <Text style={{color:C.muted,fontSize:12,marginTop:5}}>A VORQYNE fő területei egy helyen.</Text>
   </View>
   <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'}}>
    {shortcuts.map(item=><TouchableOpacity key={item.route} onPress={()=>router.push(item.route as any)} activeOpacity={.82} style={{width:'48.3%',minHeight:108,marginBottom:11,padding:13,borderRadius:19,backgroundColor:'#111628',borderWidth:1,borderColor:item.accent+'77'}}>
      <View style={{width:37,height:37,borderRadius:12,backgroundColor:item.accent+'22',alignItems:'center',justifyContent:'center'}}><Ionicons name={item.icon as any} size={20} color={item.accent}/></View>
      <Text style={{color:C.white,fontSize:12,fontWeight:'900',marginTop:10}}>{item.title}</Text>
      <Text style={{color:C.muted,fontSize:10,lineHeight:14,marginTop:3}}>{item.detail}</Text>
    </TouchableOpacity>)}
   </View>
   <GlassCard style={{marginTop:5}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:9}}><Ionicons name="information-circle-outline" size={19} color={C.cyan}/><Text style={{color:C.white,fontSize:13,fontWeight:'900'}}>Fejlesztési állapot</Text></View>
    <Text style={{color:C.muted,fontSize:11,lineHeight:17,marginTop:8}}>Ez a modul jelenleg navigációs és vizuális belépőfelület. A hozzá tartozó háttérfunkciókat külön fejlesztjük; csak ellenőrzött működés után jelöljük késznek.</Text>
   </GlassCard>
  </Screen>
 </SafeAreaView>;
}
