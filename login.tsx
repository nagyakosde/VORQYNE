import React,{useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Alert,ActivityIndicator} from 'react-native';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {C} from '@/lib/theme';
import {BrandMark} from '@/components/Brand';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';
const field={height:52,borderRadius:17,borderWidth:1,borderColor:'#65458C',backgroundColor:'#090D1B',paddingHorizontal:15,color:C.white,marginBottom:11,fontSize:14} as const;
export default function Login(){
 const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [loading,setLoading]=useState(false);
 async function signIn(){if(!email.trim()||!password){Alert.alert('Hiányzó adatok','Add meg az e-mail címedet és a jelszavadat.');return;}setLoading(true);try{const {error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});if(error)throw error;router.replace('/home');}catch(e){Alert.alert('Bejelentkezés sikertelen',e instanceof Error?e.message:'Hiba történt.');}finally{setLoading(false);}}
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/home')} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
  <View style={{alignItems:'center',marginTop:22,marginBottom:20}}><BrandMark size={70}/></View>
  <H title="Üdv újra!" sub="Jelentkezz be a saját VORQYNE-fiókodba."/>
  <GlassCard>
   <TextInput value={email} onChangeText={setEmail} placeholder="E-mail cím" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={field}/>
   <TextInput value={password} onChangeText={setPassword} placeholder="Jelszó" placeholderTextColor={C.muted} secureTextEntry style={field}/>
   {loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="BEJELENTKEZÉS" onPress={signIn} icon="log-in"/>}
   <Text onPress={()=>router.push('/forgot-password')} style={{color:C.cyan,textAlign:'center',paddingTop:16}}>Elfelejtetted a jelszavad?</Text>
   <Text onPress={()=>router.push('/register')} style={{color:C.cyan,textAlign:'center',paddingTop:14}}>Még nincs fiókod? Regisztráció</Text>
  </GlassCard>
 </Screen></SafeAreaView>;
}