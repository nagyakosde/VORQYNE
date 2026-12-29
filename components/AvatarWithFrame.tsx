import React,{useEffect,useState} from 'react';
import {View,Text,Image} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Image as ExpoImage} from 'expo-image';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {frameBasic,frameMid,frameAdv} from './WheelArtwork';
import {frameArtwork} from './FrameArtwork';
import {supabase} from '../supabase';
import {productLogo} from './ProductLogo';
import {isOwnerAccount} from '../lib/avatarIdentity';

const cache=new Map<string,string>();
const ownerCache=new Map<string,boolean>();
export function frameSource(frameId?:string|null){
 if(!frameId)return null;
 return frameId.startsWith('prem')?frameArtwork:frameId.startsWith('adv')?frameAdv:frameId.startsWith('mid')?frameMid:frameBasic;
}
export default function AvatarWithFrame({size=44,uri,name,userId,frameId,verified}:{size?:number;uri?:string|null;name?:string|null;userId?:string|null;frameId?:string|null;verified?:boolean}){
 const [resolved,setResolved]=useState<string>(frameId||(userId?cache.get(userId)||'':''));
 const [owner,setOwner]=useState<boolean>(!!(userId&&ownerCache.get(userId)));
 // Csak az owner avatarja a szárnyas V logó; másoknál a
 // saját feltöltött profilkép látszik minden felületen.
 useEffect(()=>{
  if(!userId)return;
  if(ownerCache.has(userId)){setOwner(!!ownerCache.get(userId));return;}
  let alive=true;
  (async()=>{
   try{
    const {data}=await supabase.from('profiles').select('username,role').eq('id',userId).maybeSingle();
    const value=isOwnerAccount((data as any)?.role,(data as any)?.username);
    ownerCache.set(userId,value);if(alive)setOwner(value);
   }catch{/* hiba esetén marad a kapott kép */}
  })();
  return ()=>{alive=false;};
 },[userId]);
 const effectiveUri=owner?null:uri;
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
 return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center',overflow:'visible'}}>
  {effectiveUri?<Image source={{uri:effectiveUri}} style={{width:size,height:size,borderRadius:size/2}}/>:
   <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:'transparent',alignItems:'center',justifyContent:'center',overflow:'visible'}}>
    <Image source={productLogo} style={{width:size*0.92,height:size*0.92}} resizeMode="contain"/>
   </View>}
  {!!source&&<ExpoImage source={source as any} contentFit="contain" autoplay style={{position:'absolute',left:(size-frameSize)/2,top:(size-frameSize)/2,width:frameSize,height:frameSize,backgroundColor:'transparent'}}/>}
  {!!verified&&<View pointerEvents="none" accessibilityLabel="Ellenőrzött fiók" accessible style={{position:'absolute',right:-4,bottom:-3,zIndex:3}}><Image source={productLogo} resizeMode="contain" style={{width:Math.max(18,size*0.46),height:Math.max(14,size*0.35)}}/></View>}
 </View>;
}
