import React, { useState } from 'react';
import { View, Text, SafeAreaView, Alert, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark } from '@/components/Brand';
import { Screen, H, GlowButton, GlassCard } from '@/components/PremiumUI';
import { supabase } from './supabase';

const inputStyle = {
  height: 52, borderRadius: 14, borderWidth: 1, borderColor: '#51456B',
  backgroundColor: '#0C1220', paddingHorizontal: 15, color: C.white,
  marginBottom: 11, fontSize: 14,
} as const;

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signUp() {
    const cleanUsername = username.trim().replace(/^@/, '');
    if (cleanUsername.length < 3 || cleanUsername.length > 24 || !/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      Alert.alert('Hibás felhasználónév', '3–24 karaktert használj: angol betűk, számok és aláhúzás.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Hibás e-mail cím', 'Ellenőrizd az e-mail címedet.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Túl rövid jelszó', 'A jelszó legalább 8 karakter legyen.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Nem egyeznek a jelszavak', 'A két jelszó nem ugyanaz.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: { data: { username: cleanUsername, display_name: cleanUsername } },
      });
      if (error) throw error;
      if (data.session) {
        Alert.alert('Sikeres regisztráció', 'A VORQYNE-fiókod elkészült.');
        router.replace('/home');
      } else {
        Alert.alert('Ellenőrizd az e-mailjeidet', 'Küldtünk egy megerősítő levelet. A fiókod aktiválásához nyisd meg a benne lévő hivatkozást.');
        router.back();
      }
    } catch (error) {
      Alert.alert('Nem sikerült a regisztráció', error instanceof Error ? error.message : 'Ismeretlen hiba történt.');
    } finally {
      setLoading(false);
    }
  }

  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
    <View style={{alignItems:'center',marginTop:20,marginBottom:24}}><BrandMark size={64}/></View>
    <H title="Regisztráció" sub="Hozd létre a saját VORQYNE-fiókodat!"/>
    <GlassCard>
      <TextInput value={username} onChangeText={setUsername} placeholder="Felhasználónév" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} style={inputStyle}/>
      <TextInput value={email} onChangeText={setEmail} placeholder="E-mail cím" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={inputStyle}/>
      <TextInput value={password} onChangeText={setPassword} placeholder="Jelszó (min. 8 karakter)" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={inputStyle}/>
      <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Jelszó megerősítése" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={inputStyle}/>
      <Text style={{color:C.muted,fontSize:11,lineHeight:17,marginBottom:8}}>A regisztrációval elfogadod a Felhasználási feltételeket és az Adatvédelmi irányelveket.</Text>
      {loading ? <ActivityIndicator color={C.purple} style={{marginTop:16}}/> : <GlowButton title="REGISZTRÁCIÓ" onPress={signUp}/>}
    </GlassCard>
    <Text style={{color:C.muted,textAlign:'center',marginTop:16}}>Vagy regisztrálj gyorsan</Text>
    <GlowButton title="Google folytatás" secondary onPress={()=>Alert.alert('Google','A Google OAuth szolgáltatót még be kell állítani a Supabase Auth beállításaiban.')}/>
    <GlowButton title="Apple folytatás" secondary onPress={()=>Alert.alert('Apple','Az Apple OAuth szolgáltatót még be kell állítani a Supabase Auth beállításaiban.')}/>
    <Text onPress={()=>router.back()} style={{color:C.cyan,textAlign:'center',padding:20}}>Már van fiókod? Bejelentkezés</Text>
  </Screen></SafeAreaView>;
}
