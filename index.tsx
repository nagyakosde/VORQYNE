import React, { useState } from 'react';
import {
  View, Text, StatusBar, TouchableOpacity, ActivityIndicator, Alert, ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { GlowButton } from '@/components/PremiumUI';

const slides = [
  {
    eyebrow: 'VORQYNE · FEDEZD FEL',
    title: 'Oszd meg a pillanataidat a világgal!',
    description: 'Fedezz fel új alkotókat, és kapcsolódj a közösségedhez.',
  },
  {
    eyebrow: 'VORQYNE · ÉLŐ KAPCSOLAT',
    title: 'Légy részese a LIVE élménynek!',
    description: 'Találkozz alkotókkal, beszélgess és reagálj valós időben.',
  },
  {
    eyebrow: 'VORQYNE · ALKOTÁS',
    title: 'Mutasd meg, amit csak te tudsz!',
    description: 'Készíts videókat, ossz meg pillanatokat, és fejezd ki önmagad.',
  },
  {
    eyebrow: 'VORQYNE · KÖZÖSSÉG',
    title: 'Találd meg azokat, akik inspirálnak!',
    description: 'Kövess alkotókat, fedezz fel témákat, és építs kapcsolatokat.',
  },
] as const;

const features = [
  { icon: 'play-circle-outline', title: 'Videók, amik megállítanak', sub: 'Fedezz fel új történeteket.', route: '/home' as const, accent: '#A875FF' },
  { icon: 'radio-outline', title: 'LIVE, valódi kapcsolat', sub: 'Kapcsolódj alkotókhoz valós időben.', route: '/live' as const, accent: '#55DDF2' },
  { icon: 'sparkles-outline', title: 'Alkoss szabadon', sub: 'Oszd meg a saját pillanataidat.', route: '/create' as const, accent: '#B77CFF' },
  { icon: 'people-outline', title: 'Találd meg a közösséged', sub: 'Kövesd azokat, akik inspirálnak.', route: '/explore' as const, accent: '#62DDF2' },
] as const;

export default function Welcome() {
  const [activeSlide, setActiveSlide] = useState(0);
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

  function goNext() {
    if (activeSlide < slides.length - 1) setActiveSlide(value => value + 1);
    else router.push('/register');
  }

  function goBack() {
    setActiveSlide(value => Math.max(0, value - 1));
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: '#05030D' }}>
      <StatusBar hidden />
      <LinearGradient
        colors={['#17102B', '#080713', '#050610']}
        locations={[0, 0.52, 1]}
        style={{ flex: 1 }}
      >
        <View pointerEvents="none" style={{ position: 'absolute', top: -80, right: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: '#9B4DFF1C' }} />
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 100, left: -100, width: 260, height: 260, borderRadius: 130, backgroundColor: '#31CDEB12' }} />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 22 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <View style={{ alignItems: 'center', paddingTop: 8 }}>
              <BrandMark size={70} />
              <View style={{ marginTop: 8 }}>
                <Wordmark />
              </View>
              <Text style={{ color: '#E8DFF5', fontSize: 10, fontWeight: '800', letterSpacing: 2.2, marginTop: 18 }}>
                {slides[activeSlide].eyebrow}
              </Text>
              <Text style={{ color: C.white, fontSize: 25, fontWeight: '900', textAlign: 'center', letterSpacing: -0.65, marginTop: 14, lineHeight: 32 }}>
                {slides[activeSlide].title}
              </Text>
              <Text style={{ color: '#B9B0CB', fontSize: 13, textAlign: 'center', lineHeight: 20, marginTop: 8, maxWidth: 310 }}>
                {slides[activeSlide].description}
              </Text>

              <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 17 }}>
                {slides.map((slide, index) => (
                  <TouchableOpacity
                    key={slide.eyebrow}
                    onPress={() => setActiveSlide(index)}
                    accessibilityRole="button"
                    accessibilityLabel={'Bevezető ' + (index + 1) + '. oldal'}
                    accessibilityState={{ selected: activeSlide === index }}
                    hitSlop={8}
                    style={{
                      width: activeSlide === index ? 25 : 8,
                      height: 8,
                      borderRadius: 5,
                      backgroundColor: activeSlide === index ? '#C78CFF' : '#6D5B83',
                    }}
                  />
                ))}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginTop: 14 }}>
                <TouchableOpacity
                  onPress={goBack}
                  disabled={activeSlide === 0}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: activeSlide === 0 }}
                  style={{ minHeight: 40, minWidth: 112, paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: activeSlide === 0 ? '#FFFFFF12' : '#72558F', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5, opacity: activeSlide === 0 ? 0.35 : 1 }}
                >
                  <Ionicons name="chevron-back" size={17} color={C.white} />
                  <Text style={{ color: C.white, fontSize: 10, fontWeight: '900', letterSpacing: 0.5 }}>VISSZA</Text>
                </TouchableOpacity>
                <Text style={{ color: '#AFA3C3', fontSize: 10, fontWeight: '800', letterSpacing: 1 }}>
                  {String(activeSlide + 1).padStart(2, '0')} / 04
                </Text>
                <TouchableOpacity
                  onPress={goNext}
                  accessibilityRole="button"
                  style={{ minHeight: 40, minWidth: 112, paddingHorizontal: 13, borderRadius: 14, backgroundColor: '#211532', borderWidth: 1, borderColor: '#A56AE9', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 }}
                >
                  <Text style={{ color: C.white, fontSize: 10, fontWeight: '900', letterSpacing: 0.5 }}>
                    {activeSlide === slides.length - 1 ? 'KEZDÉS' : 'TOVÁBB'}
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={C.white} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={{ marginTop: 22, gap: 10 }}>
              {features.map(item => (
                <TouchableOpacity
                  key={item.title}
                  onPress={() => router.push(item.route)}
                  activeOpacity={0.82}
                  accessibilityRole="button"
                  accessibilityLabel={item.title}
                  style={{
                    minHeight: 68,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: item.accent + '55',
                    backgroundColor: '#FFFFFF08',
                    paddingHorizontal: 13,
                    paddingVertical: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <LinearGradient
                    colors={item.accent === '#55DDF2' ? ['#55DDF2', '#4D75D8'] : ['#A855F7', '#4D75D8']}
                    style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}
                  >
                    <Ionicons name={item.icon as any} size={21} color="white" />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.white, fontSize: 12, fontWeight: '900' }}>{item.title}</Text>
                    <Text style={{ color: C.muted, fontSize: 10, marginTop: 3 }}>{item.sub}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={17} color={item.accent} />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={{ paddingTop: 20, marginTop: 'auto' }}>
            <GlowButton title="FIÓK LÉTREHOZÁSA" icon="person-add-outline" onPress={() => router.push('/register')} />
            <TouchableOpacity
              onPress={() => router.push('/login')}
              activeOpacity={0.85}
              accessibilityRole="button"
              style={{ minHeight: 50, borderRadius: 17, borderWidth: 1, borderColor: '#72558F', backgroundColor: '#100D1C', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', marginTop: 10 }}
            >
              <Ionicons name="log-in-outline" size={18} color={C.cyan} style={{ marginRight: 8 }} />
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 12, letterSpacing: 0.5 }}>BEJELENTKEZÉS</Text>
            </TouchableOpacity>

            <Text style={{ color: '#9F95B3', fontSize: 9, fontWeight: '900', letterSpacing: 1.4, textAlign: 'center', marginTop: 14, marginBottom: 8 }}>
              DEMÓ VAGY KÖZÖSSÉGI BELÉPÉS
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([
                { provider: 'google', label: 'Google', icon: 'logo-google' },
                { provider: 'apple', label: 'Apple', icon: 'logo-apple' },
                { provider: 'facebook', label: 'Facebook', icon: 'logo-facebook' },
              ] as const).map(item => (
                <TouchableOpacity
                  key={item.provider}
                  onPress={() => void socialSignIn(item.provider)}
                  disabled={socialLoading}
                  accessibilityRole="button"
                  style={{ flex: 1, height: 43, borderRadius: 14, borderWidth: 1, borderColor: '#5B4A73', backgroundColor: '#FFFFFF08', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, opacity: socialLoading ? 0.55 : 1 }}
                >
                  {socialLoading ? <ActivityIndicator size="small" color={C.purple} /> : <Ionicons name={item.icon as any} size={17} color={C.white} />}
                  <Text style={{ color: C.white, fontSize: 10, fontWeight: '900' }}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity onPress={() => router.replace('/home')} accessibilityRole="button" style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 8 }}>
              <Text style={{ color: '#BFA0E8', fontSize: 11, fontWeight: '900', letterSpacing: 1.2 }}>DEMÓ MEGTEKINTÉSE</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}
