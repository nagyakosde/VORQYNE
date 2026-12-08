import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { registerGlobals } from '@livekit/react-native';

// Expo Go does not include the native WebRTC module. Keep the app usable
// there for UI testing; the registration succeeds in a custom dev build.
try {
  registerGlobals();
} catch (error) {
  console.warn('[VORQYNE] LiveKit native WebRTC is unavailable in Expo Go. LIVE features require a development build.', error);
}

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" backgroundColor="#090D18" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#090D18' },
          animation: 'fade',
        }}
      />
    </>
  );
}
