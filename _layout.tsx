import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { registerGlobals } from '@livekit/react-native';
import UpdateManager from './UpdateManager';

// A LiveKit WebRTC globals must be registered in the native development build.
registerGlobals();

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" backgroundColor="#090D18" />
      <UpdateManager />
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