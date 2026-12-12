import React, { useState } from 'react';
import {
  View, Text, StatusBar, TouchableOpacity, ActivityIndicator, Alert, ScrollView,
  ImageBackground, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';

const socialProviders = [
  { provider: 'google', label: 'Google', icon: 'logo-google' },
  { provider: 'apple', label: 'Apple', icon: 'logo-apple' },
  { provider: 'facebook', label: 'Facebook', icon: 'logo-facebook' },
] as const;

export default function Welcome() {
  const [socialLoading, setSocialLoading] = useState(false);
  const { height } = useWindowDimensions();
  const compact = height < 780;
  const heroHeight = Math.min(compact ? 205 : 255, Math.max(175, height * 0.29));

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
      Alert.alert(
        'Közösségi bejelentkezés',
        error instanceof Error ? error.message : 'A szolgáltató most nem érhető el. Ellenőrizd a Supabase OAuth-beállításait.'
      );
    } finally {
      setSocialLoading(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: '#05030D' }}>
      <StatusBar hidden />
      <LinearGradient colors={['#10051D', '#070611', '#030710']} locations={[0, 0.54, 1]} style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1, justifyContent: 'space-between',
            paddingHorizontal: 25, paddingTop: compact ? 8 : 13, paddingBottom: compact ? 7 : 12,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center' }}>
            <View style={{ alignItems: 'center', marginBottom: compact ? 9 : 13 }}>
              <BrandMark size={compact ? 34 : 40} />
              <View style={{ marginTop: 2 }}>
                <Wordmark small />
              </View>
            </View>

            <View style={{
              width: '100%', height: heroHeight, borderRadius: 24, overflow: 'hidden',
              borderWidth: 1, borderColor: '#DD43D6', backgroundColor: '#140D25',
              shadowColor: '#D52AEF', shadowOpacity: 0.32, shadowRadius: 18, elevation: 8,
            }}>
              <ImageBackground
                source={require('./assets/welcome-creator.jpg')}
                resizeMode="cover"
                imageStyle={{ width: '100%', height: '100%' }}
                style={{ flex: 1, justifyContent: 'flex-end' }}
              >
                <LinearGradient
                  colors={['#08051115', '#08051135', '#080511E8']}
                  locations={[0, 0.45, 1]}
                  style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 15, paddingBottom: 13 }}
                >
                  <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15, backgroundColor: '#080511A8', borderWidth: 1, borderColor: '#E94BC777' }}>
                    <Text style={{ color: '#F9EFFF', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 }}>VORQYNE COMMUNITY</Text>
                  </View>
                </LinearGradient>
              </ImageBackground>
            </View>

            <Text style={{
              color: '#FBF8FF', fontSize: compact ? 25 : 28, fontWeight: '900',
              textAlign: 'center', letterSpacing: -0.7, lineHeight: compact ? 31 : 35,
              marginTop: compact ? 13 : 17, maxWidth: 340,
            }}>
              Oszd meg a pillanataidat a világgal!
            </Text>
            <Text style={{ color: '#C0B6CE', fontSize: compact ? 14 : 15, textAlign: 'center', lineHeight: 21, marginTop: 6 }}>
              Videók · LIVE · Közösség
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: compact ? 10 : 14 }}>
              {[0, 1, 2, 3].map(dot => (
                <View key={dot} style={{
                  width: dot === 0 ? 17 : 6, height: 6, borderRadius: 5,
                  backgroundColor: dot === 0 ? '#F02BAF' : '#655176',
                }} />
              ))}
            </View>
          </View>

          <View style={{ paddingTop: compact ? 9 : 14 }}>
            <TouchableOpacity onPress={() => router.push('/register')} activeOpacity={0.85} accessibilityRole="button"
              style={{ borderRadius: 30, overflow: 'hidden', shadowColor: '#F02BAF', shadowOpacity: 0.42, shadowRadius: 16, elevation: 8 }}>
              <LinearGradient colors={['#F535B8', '#CF22CF', '#7537F5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={{ minHeight: compact ? 51 : 56, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFB1F0', borderRadius: 30 }}>
                <Text style={{ color: 'white', fontSize: 14, fontWeight: '900', letterSpacing: 0.4 }}>FIÓK LÉTREHOZÁSA</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/login')} activeOpacity={0.85} accessibilityRole="button"
              style={{ minHeight: compact ? 49 : 53, borderRadius: 28, borderWidth: 1, borderColor: '#6A5A87', backgroundColor: '#171426E8', alignItems: 'center', justifyContent: 'center', marginTop: 9 }}>
              <Text style={{ color: '#F8F5FF', fontSize: 14, fontWeight: '800' }}>BEJELENTKEZÉS</Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: compact ? 12 : 16, marginBottom: compact ? 8 : 11 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: '#6A5877' }} />
              <Text style={{ color: '#BCAFCB', fontSize: 11, marginHorizontal: 12 }}>vagy folytatás</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: '#6A5877' }} />
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 17 }}>
              {socialProviders.map(item => (
                <TouchableOpacity key={item.provider} onPress={() => void socialSignIn(item.provider)}
                  disabled={socialLoading} accessibilityRole="button"
                  accessibilityLabel={'Folytatás ' + item.label + '-fiókkal'}
                  style={{
                    width: compact ? 49 : 54, height: compact ? 49 : 54, borderRadius: 28,
                    borderWidth: 1, borderColor: '#6F5C89', backgroundColor: '#171426',
                    alignItems: 'center', justifyContent: 'center', opacity: socialLoading ? 0.55 : 1,
                  }}>
                  {socialLoading
                    ? <ActivityIndicator size="small" color={C.purple} />
                    : <Ionicons name={item.icon as any} size={23} color={item.provider === 'google' ? '#EA4335' : '#FFFFFF'} />}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}
