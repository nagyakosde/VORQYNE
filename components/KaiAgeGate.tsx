import React, { useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  KidAgeGate,
  KidAgeGateError,
  KidAgeGateFail,
  KidAgeGatePass,
  KidAgeGatePending,
  KidAgeGateProhibited,
  KidCoreProvider,
  KidSessionProvider,
} from '@k-id/core-expo';
import { C } from '@/lib/theme';
import { KAI_BASE_URL, KAI_PUBLISHABLE_KEY } from '@/lib/kaiAgeCheck';

// Native Kai by k-ID age gate (Expo SDK 58). Rendered only when a
// publishable key is configured; otherwise registration keeps the
// birthdate-declaration fallback. Session/challenge ids are persisted
// so a pending parental-consent / age-verification flow can resume.
export const KAI_SESSION_KEY = '@vorqyne/kai-session-id';
export const KAI_CHALLENGE_KEY = '@vorqyne/kai-challenge-id';

const VORQYNE_PERMISSIONS = [
  'public-profile',
  'custom-avatar',
  'custom-username',
  'text-chat-private',
  'text-chat-public',
  'multiplayer',
  'send-accept-friend-requests',
  'photo-video-sharing',
  'camera-access',
  'gameplay-streaming',
  'send-gifts',
  'in-game-purchases',
  'personalized-recommendations',
  'push-notifications',
] as const;
const VORQYNE_PERMISSION_DECLARATIONS = VORQYNE_PERMISSIONS.map((name) => ({ name }));

function SlotText({ children }: { children: string }) {
  return (
    <View style={{ paddingVertical: 14 }}>
      <Text style={{ color: C.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>{children}</Text>
    </View>
  );
}

export default function KaiAgeGateStep({
  birthdate,
  email,
  onPass,
}: {
  birthdate: string;
  email: string;
  onPass: () => void;
}) {
  const passed = useRef(false);
  useEffect(() => {
    passed.current = false;
  }, []);

  return (
    <KidCoreProvider
      publishableKey={KAI_PUBLISHABLE_KEY}
      baseUrl={KAI_BASE_URL}
      declare={{ permissions: VORQYNE_PERMISSION_DECLARATIONS, supportEmail: 'nagyakos.de@gmail.com' }}
      appearance={{
        variables: {
          colorPrimary: '#7139C7',
          colorOnPrimary: '#FFFFFF',
          colorText: '#FFFFFF',
          colorTextMuted: '#B9A8D9',
          colorSurface: '#100D1C',
          colorSurfaceMuted: '#090D1B',
          colorBorder: '#65458C',
          colorDanger: '#FB7185',
          radius: 14,
        },
      }}
    >
      <KidSessionProvider
        jurisdiction="auto"
        age={{ dateOfBirth: birthdate }}
        email={email.trim().toLowerCase() || undefined}
        onChallenge={(challengeId) => {
          void AsyncStorage.setItem(KAI_CHALLENGE_KEY, challengeId).catch(() => {});
        }}
        onSession={(sessionId) => {
          void AsyncStorage.setItem(KAI_SESSION_KEY, sessionId).catch(() => {});
        }}
      >
        <KidAgeGate>
          <KidAgeGatePending>
            <SlotText>
              Ellenőrző levelet küldtünk. Nyisd meg a levélben lévő hivatkozást, majd térj vissza ide — a
              regisztráció ezután folytatható.
            </SlotText>
          </KidAgeGatePending>
          <KidAgeGateProhibited>
            <SlotText>
              A VORQYNE általános használata 16 éves kortól érhető el, ezért ezzel a korcsoporttal nem tudsz
              regisztrálni.
            </SlotText>
          </KidAgeGateProhibited>
          <KidAgeGateFail>
            <SlotText>Az életkor-ellenőrzés nem sikerült vagy lejárt. Kérlek, próbáld újra.</SlotText>
          </KidAgeGateFail>
          <KidAgeGateError>
            <SlotText>Az életkor-ellenőrző szolgáltatás most nem érhető el. Kérlek, próbáld újra később.</SlotText>
          </KidAgeGateError>
          <KidAgeGatePass>
            <PassMarker
              onPass={() => {
                if (!passed.current) {
                  passed.current = true;
                  onPass();
                }
              }}
            />
          </KidAgeGatePass>
        </KidAgeGate>
      </KidSessionProvider>
    </KidCoreProvider>
  );
}

function PassMarker({ onPass }: { onPass: () => void }) {
  useEffect(() => {
    onPass();
  }, [onPass]);
  return <SlotText>Életkor-ellenőrzés kész ✓</SlotText>;
}
