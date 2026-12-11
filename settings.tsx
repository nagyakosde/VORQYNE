import React,{useState} from 'react';
import {SafeAreaView,View,Text,TouchableOpacity,ScrollView,Switch,Alert} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard,H} from '@/components/PremiumUI';
import {supabase} from './supabase';

export default function Settings(){
 const [privateMode,setPrivateMode]=useState(false),[reduceMotion,setReduceMotion]=useState(false);
 async function signOut(){Alert.alert('Kijelentkezés','Biztosan kijelentkezel a VORQYNE-fiókodból?',[{text:'Mégse',style:'cancel'},{text:'Kijelentkezés',style:'destructive',onPress:async()=>{const {error}=await supabase.auth.signOut();if(error)Alert.alert('Hiba',error.message);else router.replace('/');}}]);}
 const Link=({icon,label,route}:{icon:any,label:string,route:string})=><TouchableOpacity onPress={()=>router.push(route as any)} style={{flexDirection:'row',alignItems:'center',paddingVertical:15,borderBottomWidth:1,borderBottomColor:C.line}}><Ionicons name={icon} size={21} color={C.purple}/><Text style={{color:C.white,fontWeight:'800',marginLeft:12,flex:1}}>{label}</Text><Ionicons name="chevron-forward" size={19} color={C.muted}/></TouchableOpacity>;
 const Toggle=({icon,label,value,onChange}:{icon:any,label:string,value:boolean,onChange:(v:boolean)=>void})=><View style={{flexDirection:'row',alignItems:'center',paddingVertical:13,borderBottomWidth:1,borderBottomColor:C.line}}><Ionicons name={icon} size={21} color={C.purple}/><Text style={{color:C.white,fontWeight:'800',marginLeft:12,flex:1}}>{label}</Text><Switch value={value} onValueChange={onChange} trackColor={{false:'#40345E',true:'#8B35F2'}} thumbColor="#FFFFFF"/></View>;
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><ScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
  <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/profile')}><Ionicons name="chevron-back" size={25} color={C.white}/></TouchableOpacity>
  <H title="Beállítások" sub="A VORQYNE-fiókod és alkalmazásélmény kezelése."/>
  <GlassCard>
   <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:4}}>FIÓK ÉS BIZTONSÁG</Text>
   <Link icon="person-circle-outline" label="Profil szerkesztése" route="/profile-edit"/>
   <Link icon="shield-checkmark-outline" label="Adatvédelem" route="/privacy"/>
   <Link icon="notifications-outline" label="Értesítési beállítások" route="/notifications"/>
   <Link icon="language-outline" label="Nyelv" route="/language"/>
   <Link icon="musical-notes-outline" label="Hang és ajándékok" route="/audio-settings"/>
  </GlassCard>
  <GlassCard>
   <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:4}}>MEGJELENÉS ÉS HASZNÁLAT</Text>
   <Toggle icon="moon-outline" label="Sötét megjelenés" value={true} onChange={()=>{}}/>
   <Toggle icon="sparkles-outline" label="Csökkentett animáció" value={reduceMotion} onChange={setReduceMotion}/>
   <Toggle icon="lock-closed-outline" label="Privát fiók (felületi kapcsoló)" value={privateMode} onChange={setPrivateMode}/>
   <Text style={{color:C.muted,fontSize:10,lineHeight:15,marginTop:9}}>A csökkentett animáció és privát fiók kapcsoló jelenleg csak a felület állapotát kezeli; tartós mentés és a teljes adatvédelmi logika külön bekötést igényel.</Text>
  </GlassCard>
  <GlassCard>
   <Link icon="help-circle-outline" label="Súgó és támogatás" route="/report"/>
   <Link icon="information-circle-outline" label="A VORQYNE-ról" route="/premium"/>
  </GlassCard>
  <TouchableOpacity onPress={signOut} style={{borderRadius:16,borderWidth:1,borderColor:'#9F315B',padding:16,alignItems:'center',backgroundColor:'#321326'}}><Text style={{color:'#FF8BB5',fontWeight:'900'}}>KIJELENTKEZÉS</Text></TouchableOpacity>
 </ScrollView></SafeAreaView>;
}
