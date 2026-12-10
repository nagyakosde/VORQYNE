import React, { useState } from 'react';
import { View, Text, SafeAreaView, Alert, TextInput, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { GlowButton, GlassCard } from '@/components/PremiumUI';
import { supabase } from './supabase';

const inputStyle = {
  height: 52, borderRadius: 17, borderWidth: 1, borderColor: '#65458C',
  backgroundColor: '#090D1B', paddingHorizontal: 15, color: C.white,
  marginBottom: 11, fontSize: 14,
} as const;

export default function Welcome() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function signIn() {
    if (!email.trim() || !password) {
      Alert.alert('Hiányzó adatok', 'Add meg az e-mail címedet és a jelszavadat.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(), password,
      });
      if (error) throw error;
      router.replace('/home');
    } catch (error) {
      Alert.alert('Nem sikerült a bejelentkezés', error instanceof Error ? error.message : 'Ismeretlen hiba történt.');
    } finally {
      setLoading(false);
    }
  }

  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><LinearGradient colors={['#1A1230','#080812','#15102A']} style={{flex:1,padding:22,justifyContent:'center'}}>
    <View style={{alignItems:'center',marginBottom:34}}><BrandMark size={104}/><View style={{marginTop:17}}><Wordmark/></View><Text style={{color:C.muted,textAlign:'center',marginTop:15,fontSize:13}}>A következő generációs közösségi platform</Text><Text style={{color:C.purple,fontSize:11,fontWeight:'800',letterSpacing:2,marginTop:6}}>VIDEÓ · LIVE · ALKOTÓK · KÖZÖSSÉG</Text></View>
    <GlassCard>
      <Text style={{fontSize:23,fontWeight:'900',color:C.white,marginBottom:4}}>Üdvözlünk!</Text>
      <Text style={{color:C.muted,marginBottom:17}}>Lépj be a VORQYNE világába.</Text>
      <TextInput value={email} onChangeText={setEmail} placeholder="E-mail cím" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={inputStyle}/>
      <TextInput value={password} onChangeText={setPassword} placeholder="Jelszó" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={inputStyle}/>
      {loading ? <ActivityIndicator color={C.purple} style={{marginTop:16}}/> : <GlowButton title="BEJELENTKEZÉS" icon="log-in" onPress={signIn}/>}
      <Text onPress={()=>router.push('/forgot-password')} style={{color:C.cyan,textAlign:'center',paddingTop:14,paddingBottom:8,fontWeight:'700'}}>Elfelejtetted a jelszavad?</Text>
      <GlowButton title="FIÓK LÉTREHOZÁSA" icon="person-add" secondary onPress={()=>router.push('/register')}/>
      <Text onPress={()=>router.push('/home')} style={{color:C.cyan,textAlign:'center',padding:15,fontWeight:'800'}}>DEMÓ MEGTEKINTÉSE</Text>
    </GlassCard>
  </LinearGradient></SafeAreaView>;
}