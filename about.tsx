import {useTr} from '@/lib/i18n/translations';
import React from 'react';
import {SafeAreaView,View,Text} from 'react-native';
import {C} from '@/lib/theme';
export default function About(){ const tr=useTr();return <SafeAreaView style={{flex:1,backgroundColor:C.bg,padding:22}}><Text style={{color:C.white,fontSize:28,fontWeight:'900'}}>{tr("A VORQYNE-ról")}</Text><Text style={{color:C.muted,marginTop:14,lineHeight:22}}>VORQYNE 0.4.15{"\n"}CREATE · CONNECT · INSPIRE{"\n\n"}Videók, LIVE és közösség egy prémium felületen.</Text></SafeAreaView>;}
