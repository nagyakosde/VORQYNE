import React,{useEffect,useState} from 'react';
import {View,Text,Image} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Image as ExpoImage} from 'expo-image';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {frameArtwork,frameBasic,frameMid,frameAdv} from './WheelArtwork';
import {supabase} from '../supabase';
import {productLogo} from './ProductLogo';

const cache=new Map<string,string>();
export function frameSource(frameId?:string|null){
 if(!frameId)return null;
 return frameId.startsWith('prem')?frameArtwork:frameId.startsWith('adv')?frameAdv:frameId.startsWith('mid')?frameMid:frameBasic;
}
export default function AvatarWithFrame({size=44,uri,name,userId,frameId,verified}:{size?:number;uri?:string|null;name?:string|null;userId?:string|null;frameId?:string|null;verified?:boolean}){
 const [resolved,setResolved]=useState<string>(frameId||(userId?cache.get(userId)||'':''));
 useEffect(()=>{
  let alive=true;
  if(frameId){setResolved(frameId);return;}
  if(!userId){AsyncStorage.getItem('@vorqyne/frame-selected').then(v=>{if(alive)setResolved(v||'');});return;}
  if(cache.has(userId)){setResolved(cache.get(userId)||'');return;}
  (async()=>{
   try{
    const {data:auth}=await supabase.auth.getUser();
    if(auth.user?.id===userId){const own=await AsyncStorage.getItem('@vorqyne/frame-selected');if(own){cache.set(userId,own);if(alive)setResolved(own);return;}}
    const {data}=await supabase.from('profiles').select('frame_id').eq('id',userId).maybeSingle();
    const value=(data as any)?.frame_id||'';cache.set(userId,value);if(alive)setResolved(value);
   }catch{if(alive)setResolved('');}
  })();
  return ()=>{alive=false;};
 },[userId,frameId]);
 const source=frameSource(resolved);
 const frameSize=Math.round(size*1.69);
 return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
  {uri?<Image source={{uri}} style={{width:size,height:size,borderRadius:size/2}}/>:
   <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:'#120E24',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
    <Image source={productLogo} style={{width:size*0.92,height:size*0.92}} resizeMode="contain"/>
   </View>}
  {!!verified&&<View style={{position:'absolute',right:-2,bottom:-2,width:Math.max(14,size*0.36),height:Math.max(14,size*0.36),borderRadius:99,backgroundColor:'#168CEB',borderWidth:1.5,borderColor:'#05040D',alignItems:'center',justifyContent:'center',zIndex:2}}><Ionicons name="checkmark" size={Math.max(9,size*0.22)} color="white"/></View>}
  {!!source&&<ExpoImage source={source as any} contentFit="contain" style={{position:'absolute',width:frameSize,height:frameSize}}/>}
 </View>;
}
