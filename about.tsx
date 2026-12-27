import React from 'react';
import {SafeAreaView,View,Text} from 'react-native';
import {C} from '@/lib/theme';
export default function About(){return <SafeAreaView style={{flex:1,backgroundColor:C.bg,padding:22}}><Text style={{color:'white',fontSize:28,fontWeight:'900'}}>A VORQYNE-ról</Text><Text style={{color:C.muted,marginTop:14,lineHeight:22}}>VORQYNE 0.4.14{"\n"}CREATE · CONNECT · INSPIRE{"\n\n"}Videók, LIVE és közösség egy prémium felületen.</Text></SafeAreaView>;}
