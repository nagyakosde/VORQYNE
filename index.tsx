import React, { useState } from 'react';
import {
  View, Text, StatusBar, TouchableOpacity, ActivityIndicator, Alert, ScrollView,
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
      <LinearGradient
        colors={['#10051D', '#070611', '#030710']}
        locations={[0, 0.54, 1]}
        style={{ flex: 1 }}
      >
        <View pointerEvents="none" style={{ position: 'absolute', top: -90, left: -150, width: 500, height: 210, borderTopWidth: 3, borderTopColor: '#F02ABF', borderTopLeftRadius: 280, borderTopRightRadius: 280, transform: [{ rotate: '-18deg' }], shadowColor: '#F02ABF', shadowOpacity: 0.9, shadowRadius: 20 }} />
        <View pointerEvents="none" style={{ position: 'absolute', top: -54, left: -130, width: 470, height: 190, borderTopWidth: 1.5, borderTopColor: '#7047FF', borderTopLeftRadius: 260, borderTopRightRadius: 260, transform: [{ rotate: '-18deg' }] }} />
        <View pointerEvents="none" style={{ position: 'absolute', bottom: -90, right: -170, width: 510, height: 220, borderBottomWidth: 3, borderBottomColor: '#216DFF', borderBottomLeftRadius: 280, borderBottomRightRadius: 280, transform: [{ rotate: '-20deg' }], shadowColor: '#276BFF', shadowOpacity: 0.8, shadowRadius: 22 }} />
        <View pointerEvents="none" style={{ position: 'absolute', bottom: -70, right: -150, width: 470, height: 190, borderBottomWidth: 1.5, borderBottomColor: '#F02ABF', borderBottomLeftRadius: 260, borderBottomRightRadius: 260, transform: [{ rotate: '-20deg' }] }} />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between', paddingHorizontal: 26, paddingTop: 18, paddingBottom: 14 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ alignItems: 'center' }}>
            <BrandMark size={67} />
            <View style={{ marginTop: 8 }}>
              <Wordmark />
            </View>

            <View style={{ width: '100%', height: 174, alignItems: 'center', justifyContent: 'center', marginTop: 18, marginBottom: 8 }}>
              <View
                style={{
                  position: 'absolute',
                  width: '78%',
                  height: 122,
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: '#287BFFAA',
                  backgroundColor: '#0A1025',
                  transform: [{ rotate: '7deg' }],
                  shadowColor: '#287BFF',
                  shadowOpacity: 0.32,
                  shadowRadius: 18,
                }}
              />
              <LinearGradient
                colors={['#28103F', '#0D102A', '#10132A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: '82%',
                  height: 132,
                  borderRadius: 22,
                  borderWidth: 1.2,
                  borderColor: '#E03BCB',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: [{ rotate: '-4deg' }],
                  shadowColor: '#E72CC5',
                  shadowOpacity: 0.4,
                  shadowRadius: 20,
                  elevation: 8,
                }}
              >
                <View style={{ position: 'absolute', top: 0, left: 14, right: 14, height: 1, backgroundColor: '#F8B5F1AA' }} />
                <View style={{ width: 76, height: 76, borderRadius: 25, borderWidth: 1.8, borderColor: '#D85EFF', backgroundColor: '#17102D', alignItems: 'center', justifyContent: 'center', shadowColor: '#D82BFF', shadowOpacity: 0.8, shadowRadius: 18 }}>
                  <LinearGradient colors={['#F02BAF', '#8A35FF', '#3B79FF']} style={{ width: 58, height: 58, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="play" size={29} color="white" style={{ marginLeft: 3 }} />
                  </LinearGradient>
                </View>
                <View style={{ position: 'absolute', bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 20, height: 2, borderRadius: 2, backgroundColor: '#F02BAF' }} />
                  <View style={{ width: 7, height: 2, borderRadius: 2, backgroundColor: '#8D5BFF' }} />
                  <View style={{ width: 7, height: 2, borderRadius: 2, backgroundColor: '#317DFF' }} />
                </View>
              </LinearGradient>
            </View>

            <Text style={{ color: '#FBF8FF', fontSize: 27, fontWeight: '900', textAlign: 'center', letterSpacing: -0.65, lineHeight: 34 }}>
              Oszd meg a pillanataidat a világgal!
            </Text>
            <Text style={{ color: '#C0B6CE', fontSize: 14, textAlign: 'center', lineHeight: 21, marginTop: 9, maxWidth: 315 }}>
              Videók · LIVE · Közösség
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 17 }}>
              {[0, 1, 2, 3].map((dot) => (
                <View key={dot} style={{ width: dot === 0 ? 17 : 6, height: 6, borderRadius: 5, backgroundColor: dot === 0 ? '#F02BAF' : '#655176' }} />
              ))}
            </View>
          </View>

          <View style={{ paddingTop: 18 }}>
            <TouchableOpacity onPress={() => router.push('/register')} activeOpacity={0.85} accessibilityRole="button" style={{ borderRadius: 30, overflow: 'hidden', shadowColor: '#F02BAF', shadowOpacity: 0.45, shadowRadius: 17, elevation: 8 }}>
              <LinearGradient colors={['#F535B8', '#CF22CF', '#7537F5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ minHeight: 54, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFB1F0', borderRadius: 30 }}>
                <Text style={{ color: 'white', fontSize: 14, fontWeight: '900', letterSpacing: 0.4 }}>FIÓK LÉTREHOZÁSA</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/login')} activeOpacity={0.85} accessibilityRole="button" style={{ minHeight: 52, borderRadius: 28, borderWidth: 1, borderColor: '#6A5A87', backgroundColor: '#171426E8', alignItems: 'center', justifyContent: 'center', marginTop: 10 }}>
              <Text style={{ color: '#F8F5FF', fontSize: 14, fontWeight: '800' }}>BEJELENTKEZÉS</Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 11 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: '#6A5877' }} />
              <Text style={{ color: '#BCAFCB', fontSize: 11, marginHorizontal: 12 }}>vagy folytatás</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: '#6A5877' }} />
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 17 }}>
              {socialProviders.map((item) => (
                <TouchableOpacity
                  key={item.provider}
                  onPress={() => void socialSignIn(item.provider)}
                  disabled={socialLoading}
                  accessibilityRole="button"
                  accessibilityLabel={'Folytatás ' + item.label + '-fiókkal'}
                  style={{ width: 53, height: 53, borderRadius: 27, borderWidth: 1, borderColor: '#6F5C89', backgroundColor: '#171426', alignItems: 'center', justifyContent: 'center', opacity: socialLoading ? 0.55 : 1 }}
                >
                  {socialLoading ? <ActivityIndicator size="small" color={C.purple} /> : <Ionicons name={item.icon as any} size={23} color={item.provider === 'google' ? '#EA4335' : '#FFFFFF'} />}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity onPress={() => router.replace('/home')} accessibilityRole="button" style={{ alignItems: 'center', paddingTop: 15, paddingBottom: 4 }}>
              <Text style={{ color: '#BCA1D8', fontSize: 10, fontWeight: '800', letterSpacing: 1 }}>DEMÓ MEGTEKINTÉSE</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}
