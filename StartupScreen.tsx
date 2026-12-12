import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, StatusBar, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { BrandMark, Wordmark } from './Brand';

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export default function StartupScreen() {
  const { width } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const wave = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(wave, { toValue: 1, duration: 2300, useNativeDriver: true }),
        Animated.timing(wave, { toValue: 0, duration: 2300, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [wave]);

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();

    const startApp = async () => {
      try {
        setStep(0);
        await wait(250);
        if (!active) return;

        if (Platform.OS === 'android' && Updates.isEnabled) {
          setStep(1);
          const update = await Updates.checkForUpdateAsync();

          if (!active) return;
          if (update.isAvailable) {
            setStep(2);
            const fetched = await Updates.fetchUpdateAsync();
            if (!active) return;

            if (fetched.isNew) {
              setStep(3);
              await wait(250);
              await Updates.reloadAsync();
              return;
            }
          }
        }
      } catch (error) {
        // Offline or a temporary update-service error must never block app launch.
        console.warn('VORQYNE startup update check:', error);
      }

      if (!active) return;
      setStep(3);
      await wait(Math.max(350, 1550 - (Date.now() - startedAt)));
      if (active) router.replace('/welcome');
    };

    void startApp();
    return () => { active = false; };
  }, []);

  const translateX = wave.interpolate({ inputRange: [0, 1], outputRange: [-width * 0.12, width * 0.12] });
  const statuses = [
    'Kapcsolat ellenőrzése',
    'Legújabb verzió keresése',
    'Frissítés letöltése (ha szükséges)',
    'Alkalmazás indítása',
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#05030D' }}>
      <StatusBar hidden />
      <LinearGradient
        colors={['#080413', '#090719', '#03040D']}
        locations={[0, 0.56, 1]}
        style={{ flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
      >
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', top: '21%', left: -width * 0.35, width: width * 1.7, height: 125,
          borderTopWidth: 2, borderTopColor: '#C83BFFAA', borderTopLeftRadius: 180, borderTopRightRadius: 180,
          transform: [{ rotate: '-13deg' }, { translateX }], shadowColor: '#E629D1', shadowOpacity: 0.8, shadowRadius: 18,
        }} />
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', top: '24%', left: -width * 0.32, width: width * 1.65, height: 130,
          borderTopWidth: 1.5, borderTopColor: '#387CFFAA', borderTopLeftRadius: 180, borderTopRightRadius: 180,
          transform: [{ rotate: '9deg' }, { translateX: Animated.multiply(translateX, -0.65) }],
        }} />
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', bottom: '13%', left: -width * 0.28, width: width * 1.6, height: 120,
          borderBottomWidth: 2, borderBottomColor: '#276BFFAA', borderBottomLeftRadius: 180, borderBottomRightRadius: 180,
          transform: [{ rotate: '-8deg' }, { translateX: Animated.multiply(translateX, -0.8) }], shadowColor: '#277BFF', shadowOpacity: 0.8, shadowRadius: 18,
        }} />
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', bottom: '10%', left: -width * 0.25, width: width * 1.55, height: 115,
          borderBottomWidth: 1.5, borderBottomColor: '#E52ACB99', borderBottomLeftRadius: 180, borderBottomRightRadius: 180,
          transform: [{ rotate: '11deg' }, { translateX }],
        }} />

        <View style={{ width: '100%', alignItems: 'center', paddingHorizontal: 28 }}>
          <View style={{ alignItems: 'center', marginBottom: 18 }}>
            <View style={{ marginBottom: 14 }}>
              <BrandMark size={104} />
            </View>
            <Wordmark />
          </View>

          <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 16, marginBottom: 14 }}>
            <ActivityIndicator size="large" color="#F02DBD" />
          </View>
          <Text style={{ color: '#FBF8FF', fontSize: 17, fontWeight: '900', letterSpacing: 0.3 }}>Betöltés...</Text>
          <Text style={{ color: '#BEB2D2', fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: 8, marginBottom: 26 }}>
            Alkalmazás ellenőrzése és frissítés keresése...
          </Text>

          <View style={{ width: '100%', maxWidth: 310, gap: 14 }}>
            {statuses.map((label, index) => {
              const complete = index < step;
              const active = index === step;
              return (
                <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{
                    width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: complete ? '#E92ABF' : 'transparent',
                    borderWidth: complete ? 0 : 1.5, borderColor: active ? '#F044C8' : '#65527F',
                    shadowColor: '#F02DBD', shadowOpacity: complete ? 0.6 : 0, shadowRadius: 9,
                  }}>
                    {complete
                      ? <Ionicons name="checkmark" size={14} color="white" />
                      : active
                        ? <ActivityIndicator size="small" color="#F044C8" />
                        : null}
                  </View>
                  <Text style={{ color: complete || active ? '#F7F1FF' : '#A69AB8', fontSize: 12, fontWeight: active ? '800' : '500' }}>{label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <Text style={{ position: 'absolute', bottom: 15, color: '#756786', fontSize: 9, letterSpacing: 2 }}>CREATE · CONNECT · INSPIRE</Text>
      </LinearGradient>
    </SafeAreaView>
  );
}
