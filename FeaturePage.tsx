import React from 'react';
import { SafeAreaView,View,Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { Screen,H,GlassCard,GlowButton } from '@/components/PremiumUI';
export function FeaturePage({title,subtitle='VORQYNE prémium funkció',icon='sparkles'}:{title:string,subtitle?:string,icon?:any}) {
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <Screen>
   <View style={{flexDirection:'row',alignItems:'center',marginTop:8,marginBottom:15}}>
    <Ionicons name="chevron-back" size={25} color={C.white} onPress={()=>router.back()}/>
    <Text style={{color:C.white,fontSize:18,fontWeight:'900',marginLeft:8}}>{title}</Text>
   </View>
   <LinearGradient colors={['#32144F','#17152D','#101526']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:26,borderWidth:1,borderColor:'#A855F799',padding:22,marginBottom:18}}>
    <View style={{width:78,height:78,borderRadius:25,backgroundColor:'#9D4EDD33',borderWidth:1,borderColor:'#D8B4FE88',alignItems:'center',justifyContent:'center',shadowColor:'#A855F7',shadowOpacity:.5,shadowRadius:18,elevation:5}}>
     <Ionicons name={icon} size={38} color={C.purple}/>
    </View>
    <Text style={{color:C.white,fontSize:25,fontWeight:'900',marginTop:17}}>{title}</Text>
    <Text style={{color:'#D2C6E8',fontSize:13,marginTop:7,lineHeight:20}}>{subtitle}</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:17}}>
     <View style={{width:7,height:7,borderRadius:4,backgroundColor:C.cyan}}/>
     <Text style={{color:C.cyan,fontSize:9,fontWeight:'900',letterSpacing:2}}>VORQYNE EXPERIENCE</Text>
    </View>
   </LinearGradient>
   <H title="Funkciók" sub="A VORQYNE egységes, prémium felülete."/>
   <GlassCard>
    <Text style={{color:C.white,fontWeight:'900',fontSize:15}}>Prémium felület és állapotok</Text>
    <Text style={{color:C.muted,fontSize:12,lineHeight:19,marginTop:7}}>A modul felülete és navigációs pontja előkészítve. A valódi szerverkapcsolatot, adatkezelést és tranzakciókat a hozzá tartozó backend-szolgáltatás implementálása és tesztelése után lehet élesnek tekinteni.</Text>
   </GlassCard>
   <GlowButton title="VISSZA" secondary onPress={()=>router.back()}/>
  </Screen>
 </SafeAreaView>;
}
