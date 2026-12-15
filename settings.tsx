import React,{useEffect,useState} from 'react';
import {SafeAreaView,View,Text,TouchableOpacity,ScrollView,Switch,Alert,ActivityIndicator} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard,H} from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';
import {supabase} from './supabase';

const REDUCE_MOTION_KEY='@vorqyne/reduce-motion';
const AUTO_LOGIN_KEY='@vorqyne/auto-login';

export default function Settings(){
 const [reduceMotion,setReduceMotion]=useState(false);
 const [autoLogin,setAutoLogin]=useState(false);
 const [loadingPreference,setLoadingPreference]=useState(true);
 const [savingPreference,setSavingPreference]=useState(false);
 useEffect(()=>{
  let alive=true;
  Promise.all([AsyncStorage.getItem(REDUCE_MOTION_KEY),AsyncStorage.getItem(AUTO_LOGIN_KEY)]).then(([v,a])=>{if(alive){setReduceMotion(v==='true');setAutoLogin(a==='true');}})
   .catch(()=>Alert.alert('Beállítások','A helyi beállítás nem tölthető be.'))
   .finally(()=>{if(alive)setLoadingPreference(false);});
  return()=>{alive=false;};
 },[]);
 async function toggleReduceMotion(value:boolean){
  const previous=reduceMotion;
  setReduceMotion(value);setSavingPreference(true);
  try{await AsyncStorage.setItem(REDUCE_MOTION_KEY,String(value));}
  catch{setReduceMotion(previous);Alert.alert('Mentési hiba','A beállítást nem sikerült elmenteni.');}
  finally{setSavingPreference(false);}
 }
 async function toggleAutoLogin(value:boolean){setAutoLogin(value);await AsyncStorage.setItem(AUTO_LOGIN_KEY,String(value));if(!value)await AsyncStorage.removeItem('@vorqyne/remember-email');}
 async function signOut(){
  Alert.alert('Kijelentkezés','Biztosan kijelentkezel a VORQYNE-fiókodból?',[
   {text:'Mégse',style:'cancel'},
   {text:'Kijelentkezés',style:'destructive',onPress:async()=>{
    const {error}=await supabase.auth.signOut();
    if(error)Alert.alert('Hiba',error.message);else router.replace('/');
   }}
  ]);
 }
 const Link=({icon,label,route,description}:{icon:any,label:string,route:string,description?:string})=>
  <TouchableOpacity onPress={()=>router.push(route as any)} activeOpacity={.78}
   style={{flexDirection:'row',alignItems:'center',paddingVertical:15,borderBottomWidth:1,borderBottomColor:C.line}}>
   <View style={{width:39,height:39,borderRadius:13,backgroundColor:'#A855F722',alignItems:'center',justifyContent:'center'}}>
    <Ionicons name={icon} size={20} color={C.purple}/>
   </View>
   <View style={{marginLeft:12,flex:1}}>
    <Text style={{color:C.white,fontWeight:'800',fontSize:13}}>{label}</Text>
    {description?<Text style={{color:C.muted,fontSize:10,marginTop:3}}>{description}</Text>:null}
   </View>
   <Ionicons name="chevron-forward" size={18} color={C.muted}/>
  </TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <ScrollView contentContainerStyle={{padding:18,paddingBottom:122}} showsVerticalScrollIndicator={false}>
   <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/profile')} style={{height:38,justifyContent:'center'}}>
    <Ionicons name="chevron-back" size={25} color={C.white}/>
   </TouchableOpacity>
   <View style={{marginTop:8,marginBottom:19}}>
    <Text style={{color:'#C78CFF',fontSize:10,fontWeight:'900',letterSpacing:3.2}}>V O R Q Y N E  /  P R E F E R E N C E S</Text>
    <Text style={{color:C.white,fontSize:31,fontWeight:'900',letterSpacing:-.8,marginTop:8}}>Beállítások</Text>
    <Text style={{color:C.muted,fontSize:13,lineHeight:20,marginTop:6}}>A fiókod és az alkalmazásélmény személyre szabása.</Text>
   </View>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>FIÓK ÉS BIZTONSÁG</Text>
    <Link icon="person-circle-outline" label="Profil szerkesztése" description="Név, felhasználónév és profilkép" route="/profile-edit"/>
    <Link icon="shield-checkmark-outline" label="Adatvédelem" description="Láthatóság és fiókbiztonság" route="/privacy"/>
    <Link icon="notifications-outline" label="Értesítések" description="Értesítési központ és olvasatlan események" route="/notifications"/>
    <Link icon="language-outline" label="Nyelv" description="Az alkalmazás nyelvének kiválasztása" route="/language"/>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>MEGJELENÉS ÉS HASZNÁLAT</Text>
    <View style={{flexDirection:'row',alignItems:'center',paddingVertical:14}}>
     <View style={{width:39,height:39,borderRadius:13,backgroundColor:'#A855F722',alignItems:'center',justifyContent:'center'}}>
      <Ionicons name="moon-outline" size={20} color={C.purple}/>
     </View>
     <View style={{marginLeft:12,flex:1}}>
      <Text style={{color:C.white,fontWeight:'800',fontSize:13}}>Sötét megjelenés</Text>
      <Text style={{color:C.muted,fontSize:10,marginTop:3}}>A VORQYNE jelenlegi alapértelmezett témája</Text>
     </View>
     <View style={{paddingHorizontal:11,paddingVertical:7,borderRadius:12,backgroundColor:'#281A40',borderWidth:1,borderColor:'#7044A0'}}>
      <Text style={{color:'#D8B4FE',fontSize:10,fontWeight:'900'}}>AKTÍV</Text>
     </View>
    </View>
    <View style={{height:1,backgroundColor:C.line}}/>
    <View style={{flexDirection:'row',alignItems:'center',paddingVertical:14}}>
     <View style={{width:39,height:39,borderRadius:13,backgroundColor:'#A855F722',alignItems:'center',justifyContent:'center'}}>
      <Ionicons name="sparkles-outline" size={20} color={C.purple}/>
     </View>
     <View style={{marginLeft:12,flex:1}}>
      <Text style={{color:C.white,fontWeight:'800',fontSize:13}}>Csökkentett animáció</Text>
      <Text style={{color:C.muted,fontSize:10,marginTop:3}}>Mentett beállítás ezen az eszközön</Text>
     </View>
     {loadingPreference||savingPreference?<ActivityIndicator color={C.purple}/>:<Switch value={reduceMotion} onValueChange={toggleReduceMotion} trackColor={{false:'#40345E',true:'#8B35F2'}} thumbColor="#FFFFFF"/>}
    </View>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>TÁMOGATÁS</Text>
    <Link icon="help-circle-outline" label="Súgó és támogatás" description="Segítség és hibabejelentés" route="/report"/>
    <Link icon="information-circle-outline" label="A VORQYNE-ról" description="Információ az alkalmazásról" route="/premium"/>
    <Link icon="musical-notes-outline" label="Hang és ajándékok" description="LIVE-hangélmény beállításai" route="/audio-settings"/>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}><Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5}}>BIZTONSÁGI BEÁLLÍTÁSOK</Text><View style={{flexDirection:'row',alignItems:'center',paddingTop:14}}><View style={{flex:1}}><Text style={{color:C.white,fontWeight:'800'}}>Automatikus belépés</Text><Text style={{color:C.muted,fontSize:10,marginTop:3}}>Kikapcsolva az app nem lép be automatikusan.</Text></View><Switch value={autoLogin} onValueChange={toggleAutoLogin}/></View></GlassCard>
   <TouchableOpacity onPress={signOut} activeOpacity={.82} style={{borderRadius:17,borderWidth:1,borderColor:'#9F315B',padding:16,alignItems:'center',backgroundColor:'#321326',flexDirection:'row',justifyContent:'center',gap:9}}>
    <Ionicons name="log-out-outline" size={18} color="#FF8BB5"/>
    <Text style={{color:'#FF8BB5',fontWeight:'900',letterSpacing:.5}}>KIJELENTKEZÉS</Text>
   </TouchableOpacity>
  </ScrollView>
  <PrimaryNav />
 </SafeAreaView>;
}
