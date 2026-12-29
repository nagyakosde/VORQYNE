import {useAppTheme} from '@/lib/appTheme';
import React,{useEffect,useState} from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,DeviceEventEmitter} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {EUROPEAN_LANGUAGES,deviceLanguage} from '@/lib/i18n';
import {LANGUAGE_CHANGED_EVENT} from '@/lib/i18n/translations';
import { PullRefreshScrollView } from '@/components/PullRefresh';
export default function Language(){
 useAppTheme();
 const [selected,setSelected]=useState<string>(deviceLanguage());
 useEffect(()=>{AsyncStorage.getItem('@vorqyne/language').then(v=>{if(v)setSelected(v);});},[]);
 async function choose(code:string){setSelected(code);await AsyncStorage.setItem('@vorqyne/language',code);DeviceEventEmitter.emit(LANGUAGE_CHANGED_EVENT,code);}
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><PullRefreshScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <Text style={{color:C.white,fontSize:28,fontWeight:'900',marginVertical:16}}>Nyelv</Text>
 {EUROPEAN_LANGUAGES.map(l=><TouchableOpacity key={l.code} onPress={()=>choose(l.code)} style={{flexDirection:'row',alignItems:'center',paddingVertical:14,borderBottomWidth:1,borderBottomColor:C.line}}>
 <Text style={{color:C.white,flex:1,fontWeight:'700'}}>{l.name}</Text>
 {selected===l.code&&<Ionicons name="checkmark-circle" size={24} color="#C9A24B"/>}
 </TouchableOpacity>)}
 </PullRefreshScrollView></SafeAreaView>;
}
