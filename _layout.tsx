import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { registerGlobals } from '@livekit/react-native';

registerGlobals();

export default function RootLayout(){return <><StatusBar style="light" backgroundColor="#090D18"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:'#090D18'},animation:'fade'}}/></>}
