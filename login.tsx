import React, { useEffect, useRef, useState } from 'react';
import { useT, useTr} from '@/lib/i18n/translations';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, StatusBar, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { supabase } from './supabase';

const socialProviders = [
  { provider: 'google', label: 'Google', icon: 'logo-google' },
  { provider: 'apple', label: 'Apple', icon: 'logo-apple' },
  { provider: 'facebook', label: 'Facebook', icon: 'logo-facebook' },
] as const;

export default function Login() {
 const t=useT(); const tr=useTr();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const failedAttempts = useRef(0);
  const [remember,setRemember]=useState(false);
  const [autoLogin,setAutoLogin]=useState(false);
  useEffect(()=>{void (async()=>{const [e,r,a,pw]=await Promise.all([AsyncStorage.getItem('@vorqyne/remember-email'),AsyncStorage.getItem('@vorqyne/remember'),AsyncStorage.getItem('@vorqyne/auto-login'),AsyncStorage.getItem('@vorqyne/remember-password')]);if(e)setEmail(e);if(pw)setPassword(pw);setRemember(r==='true');setAutoLogin(a==='true');if(a==='true'){const {data}=await supabase.auth.getSession();if(data.session)router.replace('/home');}})();},[]);

  async function signIn() {
    if (!email.trim() || !password) {
      Alert.alert('Hiányzó adatok', tr("Add meg az e-mail címedet és a jelszavadat."));
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;
      await AsyncStorage.multiSet([['@vorqyne/remember',String(remember||autoLogin)],['@vorqyne/auto-login',String(autoLogin)],['@vorqyne/remember-email',(remember||autoLogin)?email.trim().toLowerCase():''],['@vorqyne/remember-password',(remember||autoLogin)?password:'']]);
      router.replace('/home');
    } catch (error) {
      failedAttempts.current += 1;
      if (failedAttempts.current >= 3) {
        failedAttempts.current = 0;
        await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
        Alert.alert('Hibás azonosító vagy jelszó!', tr("Három téves próbálkozás után jelszó-visszaállító e-mailt küldtünk a megadott címre."));
      } else {
        Alert.alert('Hibás azonosító vagy jelszó!', tr("Kérlek próbáld meg újra!"));
      }
    } finally {
      setLoading(false);
    }
  }

  async function socialSignIn(provider: 'google' | 'apple' | 'facebook') {
    if (socialLoading) return;
    setSocialLoading(true);
    try {
      const redirectTo = Linking.createURL('auth/callback');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error) throw error;
      if (!data.url) throw new Error('A bejelentkezési hivatkozás nem érkezett meg.');
      await Linking.openURL(data.url);
    } catch (error) {
      Alert.alert('Hibás azonosító vagy jelszó!', tr("Kérlek próbáld meg újra!"));
    } finally {
      setSocialLoading(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: '#070B19' }}>
      <StatusBar hidden />
      <View style={{ flex: 1 }}><AuroraBackdrop />
        <View pointerEvents="none" style={{ position: 'absolute', top: -90, left: -160, width: 510, height: 220, borderTopWidth: 3, borderTopColor: '#F59E0B', borderTopLeftRadius: 280, borderTopRightRadius: 280, transform: [{ rotate: '-18deg' }], shadowColor: '#F59E0B', shadowOpacity: 0.8, shadowRadius: 20 }} />
        <View pointerEvents="none" style={{ position: 'absolute', bottom: -90, right: -160, width: 510, height: 220, borderBottomWidth: 3, borderBottomColor: '#BFE0EE', borderBottomLeftRadius: 280, borderBottomRightRadius: 280, transform: [{ rotate: '-20deg' }], shadowColor: '#BFE0EE', shadowOpacity: 0.7, shadowRadius: 20 }} />

        <KeyboardSafeView><ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 25, paddingTop: 16, paddingBottom: 20 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/')} accessibilityRole="button" style={{ height: 42, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Ionicons name="chevron-back" size={22} color="white" />
            <Text style={{ color: '#DDE8F2', fontWeight: '700', fontSize: 12 }}>{t('back')}</Text>
          </TouchableOpacity>

          <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 27 }}>
            <BrandMark size={66} />
            <View style={{ marginTop: 8 }}>
              <Wordmark />
            </View>
          </View>

          <Text style={{ color: '#FAFCFD', fontSize: 29, fontWeight: '900', textAlign: 'center', marginBottom: 22 }}>
            {t('login')}
          </Text>

          <View style={{ minHeight: 60, borderRadius: 30, borderWidth: 1, borderColor: '#C9A24B', backgroundColor: '#141E26C9', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, marginBottom: 13 }}>
            <Ionicons name="person-outline" size={22} color="#F0F5FA" />
            <TextInput value={email} onChangeText={setEmail} placeholder={tr("E-mail vagy felhasználónév")} placeholderTextColor="#B6A9C6" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} returnKeyType="next" style={{ flex: 1, marginLeft: 13, minHeight: 58, color: 'white', fontSize: 14 }} />
          </View>

          <View style={{ minHeight: 60, borderRadius: 30, borderWidth: 1, borderColor: '#C9A24B', backgroundColor: '#141E26C9', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, marginBottom: 12 }}>
            <Ionicons name="lock-closed-outline" size={22} color="#F0F5FA" />
            <TextInput value={password} onChangeText={setPassword} placeholder={tr("Jelszó")} placeholderTextColor="#B6A9C6" secureTextEntry={!showPassword} autoCapitalize="none" returnKeyType="done" onSubmitEditing={signIn} style={{ flex: 1, marginLeft: 13, minHeight: 58, color: 'white', fontSize: 14 }} />
            <TouchableOpacity onPress={() => setShowPassword(value => !value)} accessibilityRole="button" accessibilityLabel={showPassword ? tr("Jelszó elrejtése") : tr("Jelszó megjelenítése")} hitSlop={8}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color="#F0F5FA" />
            </TouchableOpacity>
          </View>

          {[[tr("Adatok megjegyzése"),remember,setRemember],[tr("Adatok megjegyzése és automatikus belépés"),autoLogin,setAutoLogin]].map(([label,value,setter]:any)=><TouchableOpacity key={label} onPress={()=>setter(!value)} style={{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:8}}><Ionicons name={value?'checkbox':'square-outline'} size={24} color="#C9A24B"/><Text style={{color:'white',fontWeight:'700'}}>{label}</Text></TouchableOpacity>)}
          <TouchableOpacity onPress={() => router.push('/forgot-password')} accessibilityRole="button" style={{ alignSelf: 'flex-end', paddingVertical: 8 }}>
            <Text style={{ color: '#F2DCA8', fontSize: 13, fontWeight: '700' }}>{tr("Elfelejtetted a jelszavad?")}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => void signIn()} disabled={loading} accessibilityRole="button" style={{ borderRadius: 30, overflow: 'hidden', marginTop: 12, shadowColor: '#F59E0B', shadowOpacity: 0.48, shadowRadius: 18, elevation: 8, opacity: loading ? 0.65 : 1 }}>
            <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 58, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F4E4BE', borderRadius: 30 }}>
              {loading ? <ActivityIndicator color="white" /> : <Text style={{ color: '#1A1405', fontSize: 16, fontWeight: '900' }}>{t('login')}</Text>}
            </LinearGradient>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 26, marginBottom: 15 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: '#6B5879' }} />
            <Text style={{ color: '#C9D6E1', fontSize: 12, marginHorizontal: 12 }}>{tr("vagy folytatás")}</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: '#6B5879' }} />
          </View>

          <View style={{ gap: 10 }}>
            {socialProviders.map(item => (
              <TouchableOpacity key={item.provider} onPress={() => void socialSignIn(item.provider)} disabled={socialLoading} accessibilityRole="button" style={{ minHeight: 53, borderRadius: 28, borderWidth: 1, borderColor: '#C9A24B', backgroundColor: '#141E26A8', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 13, opacity: socialLoading ? 0.55 : 1 }}>
                {socialLoading ? <ActivityIndicator size="small" color="#C9A24B" /> : <Ionicons name={item.icon as any} size={22} color={item.provider === 'google' ? '#EA4335' : 'white'} />}
                <Text style={{ color: 'white', fontSize: 14, fontWeight: '800' }}>{item.label}-fiókkal</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 26, paddingBottom: 8 }}>
            <Text style={{ color: '#DDE6ED', fontSize: 13 }}>{tr("Nincs fiókod?")}</Text>
            <Text onPress={() => router.push('/register')} style={{ color: '#F59E0B', fontSize: 13, fontWeight: '900' }}>{t('register')}</Text>
          </View>
        </ScrollView></KeyboardSafeView>
      </View>
    </SafeAreaView>
  );
}
