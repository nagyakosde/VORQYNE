import React,{useEffect} from 'react';
import {ActivityIndicator,SafeAreaView,Text,View} from 'react-native';
import {router} from 'expo-router';
import {C} from '@/lib/theme';

export default function ResetPasswordRedirect(){
 useEffect(()=>{router.replace('/forgot-password');},[]);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg,justifyContent:'center',alignItems:'center'}}>
  <View style={{alignItems:'center',gap:12}}>
   <ActivityIndicator color={C.purple}/>
   <Text style={{color:C.white}}>Átirányítás a kódos jelszó-visszaállításhoz…</Text>
  </View>
 </SafeAreaView>;
}