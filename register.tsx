import React, { useState } from 'react';
import { View, Text, SafeAreaView, Alert, TextInput, ActivityIndicator, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { Screen, H, GlowButton, GlassCard } from '@/components/PremiumUI';
import { supabase } from './supabase';

const inputStyle = { height: 52, borderRadius: 17, borderWidth: 1, borderColor: '#65458C', backgroundColor: '#090D1B', paddingHorizontal: 15, color: C.white, marginBottom: 11, fontSize: 14 } as const;

export default function Register() {
  const [username,setUsername]=useState('');
  const [nickname,setNickname]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [confirmPassword,setConfirmPassword]=useState('');
  const [usernameState,setUsernameState]=useState<'idle'|'checking'|'available'|'taken'>('idle');
  const [loading,setLoading]=useState(false);
  const [acceptedTerms,setAcceptedTerms]=useState(false);

  async function checkUsername(value=username) {
    const clean=value.trim().replace(/^@/,'');
    if(clean.length<3||clean.length>24||!/^[a-zA-Z0-9_]+$/.test(clean)){setUsernameState('idle');return false;}
    setUsernameState('checking');
    const {data,error}=await supabase.rpc('vorqyne_username_available',{p_username:clean,p_user_id:null});
    if(error){setUsernameState('idle');return false;}
    const available=data===true;
    setUsernameState(available?'available':'taken');
    return available;
  }

  async function signUp() {
    const cleanUsername=username.trim().replace(/^@/,'');
    const cleanNickname=nickname.trim();
    if(cleanUsername.length<3||cleanUsername.length>24||!/^[a-zA-Z0-9_]+$/.test(cleanUsername)){
      Alert.alert('Hibás felhasználónév','3–24 karaktert használj: angol betűk, számok és aláhúzás.');return;
    }
    if(cleanNickname.length<2||cleanNickname.length>30){Alert.alert('Hibás becenév','A becenév 2–30 karakter hosszú lehet.');return;}
    if(!await checkUsername(cleanUsername)){Alert.alert('Foglalt felhasználónév','Ez a felhasználónév már foglalt, vagy most nem ellenőrizhető. Válassz másikat.');return;}
    if(!email.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){Alert.alert('Hibás e-mail cím','Ellenőrizd az e-mail címedet.');return;}
    if(password.length<8){Alert.alert('Túl rövid jelszó','A jelszó legalább 8 karakter legyen.');return;}
    if(password!==confirmPassword){Alert.alert('Nem egyeznek a jelszavak','A két jelszó nem ugyanaz.');return;}
    if(!acceptedTerms){Alert.alert('Elfogadás szükséges','A regisztrációhoz fogadd el a Felhasználási feltételeket és az Adatvédelmi irányelveket.');return;}
    setLoading(true);
    try{
      const {data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{username:cleanUsername,display_name:cleanNickname}}});
      if(error)throw error;
      if(data.session){Alert.alert('Sikeres regisztráció','A VORQYNE-fiókod elkészült.');router.replace('/home');}
      else{Alert.alert('Ellenőrizd az e-mailjeidet','Küldtünk egy megerősítő levelet. A fiókod aktiválásához nyisd meg a benne lévő hivatkozást.');router.back();}
    }catch(error){Alert.alert('Nem sikerült a regisztráció',error instanceof Error?error.message:'Ismeretlen hiba történt.');}
    finally{setLoading(false);}
  }
  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
    <TouchableOpacity onPress={()=>router.back()} style={{height:44,justifyContent:'center',flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:7}}><Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'700'}}>Vissza</Text></TouchableOpacity>
    <View style={{alignItems:'center',marginTop:10,marginBottom:20}}><BrandMark size={64}/></View>
    <H title="Regisztráció" sub="Hozd létre a saját VORQYNE-fiókodat!"/>
    <GlassCard>
      <Text style={{color:C.muted,fontSize:11,marginBottom:6}}>Felhasználónév · 3–24 karakter</Text>
      <TextInput value={username} onChangeText={v=>{setUsername(v.replace(/[^a-zA-Z0-9_@]/g,''));setUsernameState('idle');}} onBlur={()=>{void checkUsername();}} placeholder="pl. nagyakos" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} maxLength={25} style={inputStyle}/>
      {usernameState!=='idle'&&<Text style={{color:usernameState==='available'?'#34D399':usernameState==='taken'?'#FB7185':C.muted,fontSize:11,marginTop:-5,marginBottom:10}}>{usernameState==='checking'?'Ellenőrzés…':usernameState==='available'?'✓ Ez a név szabad':'Ez a név már foglalt'}</Text>}
      <Text style={{color:C.muted,fontSize:11,marginBottom:6}}>Becenév / megjelenő név · 2–30 karakter</Text>
      <TextInput value={nickname} onChangeText={setNickname} placeholder="Ahogy mások látnak" placeholderTextColor={C.muted} maxLength={30} style={inputStyle}/>
      <TextInput value={email} onChangeText={setEmail} placeholder="E-mail cím" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={inputStyle}/>
      <TextInput value={password} onChangeText={setPassword} placeholder="Jelszó (min. 8 karakter)" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={inputStyle}/>
      <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Jelszó megerősítése" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={inputStyle}/>
      <TouchableOpacity onPress={()=>setAcceptedTerms(value=>!value)} activeOpacity={0.85} style={{flexDirection:'row',alignItems:'center',gap:10,marginBottom:12,paddingVertical:7}}>
        <View style={{width:22,height:22,borderRadius:6,borderWidth:1.5,borderColor:acceptedTerms?'#C77DFF':'#76658D',backgroundColor:acceptedTerms?'#7139C7':'#0B0D18',alignItems:'center',justifyContent:'center'}}>
          {acceptedTerms&&<Ionicons name="checkmark" size={16} color="white"/>}
        </View>
        <Text style={{color:C.muted,fontSize:11,lineHeight:17,flex:1}}>Elfogadom a Felhasználási feltételeket és az Adatvédelmi irányelveket.</Text>
      </TouchableOpacity>
      {loading?<ActivityIndicator color={C.purple} style={{marginTop:16}}/>:<GlowButton title="REGISZTRÁCIÓ" onPress={signUp}/>}
    </GlassCard>
    <Text style={{color:C.muted,textAlign:'center',marginTop:16}}>Vagy regisztrálj gyorsan</Text>
    <GlowButton title="Google folytatás" secondary onPress={()=>Alert.alert('Google','A Google OAuth szolgáltatót még be kell állítani a Supabase Auth beállításaiban.')}/>
    <GlowButton title="Apple folytatás" secondary onPress={()=>Alert.alert('Apple','Az Apple OAuth szolgáltatót még be kell állítani a Supabase Auth beállításaiban.')}/>
    <Text onPress={()=>router.back()} style={{color:C.cyan,textAlign:'center',padding:20}}>Már van fiókod? Bejelentkezés</Text>
  </Screen></SafeAreaView>;
}