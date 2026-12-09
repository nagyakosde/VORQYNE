import React,{useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Alert,ActivityIndicator} from 'react-native';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {C} from '@/lib/theme';
import {BrandMark} from '@/components/Brand';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';
const field={height:52,borderRadius:14,borderWidth:1,borderColor:'#51456B',backgroundColor:'#0C1220',paddingHorizontal:15,color:C.white,marginBottom:14,fontSize:14} as const;
export default function ForgotPassword(){
 const [email,setEmail]=useState('');const [loading,setLoading]=useState(false);
 async function send(){
  const clean=email.trim().toLowerCase();
  if(!clean||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)){Alert.alert('Ellenőrizd az e-mail címet','Adj meg egy érvényes e-mail címet.');return;}
  setLoading(true);
  try{
   const {error}=await supabase.auth.resetPasswordForEmail(clean,{redirectTo:'vorqyne://reset-password'});
   if(error)throw error;
   Alert.alert('E-mail elküldve','Ha ehhez a címhez VORQYNE-fiók tartozik, elküldtük a visszaállító hivatkozást. Nézd meg a beérkező leveleket és a spam mappát is.');
  }catch(e){Alert.alert('Nem sikerült elküldeni',e instanceof Error?e.message:'Ismeretlen hiba történt.');}
  finally{setLoading(false);}
 }
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.back()} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
  <View style={{alignItems:'center',marginTop:22,marginBottom:20}}><BrandMark size={70}/></View>
  <H title="Jelszó visszaállítása" sub="Add meg a regisztrációhoz használt e-mail címedet. Küldünk egy biztonságos visszaállító hivatkozást."/>
  <GlassCard>
   <TextInput value={email} onChangeText={setEmail} placeholder="E-mail cím" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={field}/>
   {loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="VISSZAÁLLÍTÓ E-MAIL KÜLDÉSE" onPress={send} icon="mail"/>}
  </GlassCard>
 </Screen></SafeAreaView>;
}