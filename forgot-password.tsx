import React,{useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Alert,ActivityIndicator} from 'react-native';
import {router} from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {C} from '@/lib/theme';
import {BrandMark} from '@/components/Brand';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';

const field={height:54,borderRadius:14,borderWidth:1,borderColor:'#51456B',backgroundColor:'#0C1220',paddingHorizontal:15,color:C.white,marginBottom:13,fontSize:15} as const;

export default function ForgotPassword(){
 const [email,setEmail]=useState('');
 const [loading,setLoading]=useState(false);
 const clean=email.trim().toLowerCase();

 async function sendResetLink(){
  if(!clean||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)){
   Alert.alert('Ellenőrizd az e-mail címet','Adj meg egy érvényes e-mail címet.');return;
  }
  setLoading(true);
  try{
   const {error}=await supabase.auth.resetPasswordForEmail(clean,{
    redirectTo:'vorqyne://reset-password'
   });
   if(error)throw error;
   Alert.alert(
    'Ellenőrizd az e-mailjeidet',
    'Ha a címhez VORQYNE-fiók tartozik, elküldtük a jelszó-visszaállító hivatkozást. Nyisd meg az e-mailt ezen a telefonon, majd koppints a Jelszó visszaállítása hivatkozásra.'
   );
  }catch(error){
   Alert.alert('Nem sikerült elküldeni',error instanceof Error?error.message:'Ismeretlen hiba történt.');
  }finally{setLoading(false);}
 }

 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.back()} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}>
   <Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text>
  </TouchableOpacity>
  <View style={{alignItems:'center',marginTop:22,marginBottom:20}}><BrandMark size={70}/></View>
  <H title="Jelszó visszaállítása" sub="Add meg a VORQYNE-fiókodhoz tartozó e-mail-címet. Biztonságos visszaállító hivatkozást küldünk."/>
  <GlassCard>
   <TextInput value={email} onChangeText={setEmail} placeholder="E-mail cím" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={field}/>
   {loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="VISSZAÁLLÍTÓ LINK KÜLDÉSE" onPress={sendResetLink} icon="mail"/>}
  </GlassCard>
 </Screen></SafeAreaView>;
}
