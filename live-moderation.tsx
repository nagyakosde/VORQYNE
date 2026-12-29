import React from 'react';
import { SafeAreaView, View, Text, ScrollView } from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { Screen, GlassCard } from '@/components/PremiumUI';
export default function LiveModeration(){
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen><ScrollView>
  <Text style={{color:C.white,fontSize:26,fontWeight:'900',marginTop:18}}>LIVE moderáció</Text>
  <Text style={{color:C.muted,marginTop:8,lineHeight:20}}>A LIVE gazda moderátori jogosultságot adhat bármely nézőnek.</Text>
  {[
   ['shield-checkmark','Moderátor','A moderátor a zavaró néző chatjét 24 órára némíthatja.'],
   ['volume-mute','Némítás','A némítás időtartama minden esetben 24 óra.'],
   ['ban','Kitiltás','Első kitiltás: 24 óra. Ismétléskor: 1 hét, majd 1 hónap, és fokozatosan tovább nő.'],
  ].map(([icon,title,body])=><GlassCard key={title} style={{marginTop:14,padding:18}}><Ionicons name={icon as any} size={28} color="#C9A24B"/><Text style={{color:C.white,fontWeight:'900',fontSize:17,marginTop:10}}>{title}</Text><Text style={{color:C.muted,marginTop:6,lineHeight:20}}>{body}</Text></GlassCard>)}
 </ScrollView></Screen></SafeAreaView>;
}
