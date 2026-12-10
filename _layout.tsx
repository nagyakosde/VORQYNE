import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { registerGlobals } from '@livekit/react-native';
import UpdateManager from './UpdateManager';
import { C } from '@/lib/theme';

registerGlobals();

export default function RootLayout() {
  return <>
    <StatusBar style="light" backgroundColor={C.bg} />
    <UpdateManager />
    <Stack screenOptions={{ headerShown:false, contentStyle:{backgroundColor:C.bg}, animation:'fade' }} />
  </>;
}
