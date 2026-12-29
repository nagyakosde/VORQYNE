import React from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import { PullRefreshScrollView } from '@/components/PullRefresh';
export default function Screen(){return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><PullRefreshScrollView contentContainerStyle={{padding:18}}>
<TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
<Text style={{color:C.white,fontSize:28,fontWeight:'900',marginVertical:16}}>Súgó és támogatás</Text>
{[['Hibabejelentés','Írd le a hibát, melyik képernyőn történt, és mit nyomtál meg előtte.'],['Jelentés','Zavaró tartalmat vagy felhasználót a LIVE moderációban is jelenthetsz.'],['Fióksegítség','Elfelejtett jelszónál a bejelentkező felületen kérhetsz visszaállító e-mailt.']].map(([t,b])=><GlassCard key={t} style={{marginBottom:12,padding:18}}><Text style={{color:C.white,fontWeight:'900',fontSize:16}}>{t}</Text><Text style={{color:C.muted,marginTop:6,lineHeight:20}}>{b}</Text></GlassCard>)}
</PullRefreshScrollView></SafeAreaView>;}
