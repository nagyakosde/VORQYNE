import React,{useEffect,useState} from 'react';
import {View,Text,Image} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {Image as ExpoImage} from 'expo-image';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {frameArtworkFor} from './frame8';
import {supabase} from '../supabase';
import {productLogo} from './ProductLogo';
import {isOwnerAccount} from '../lib/avatarIdentity';
import {FRAME_SELECTED_KEY,getCachedFrame,hasFrameCache,setFrameForUser,subscribeFrameChanges,resolveFrameId} from '../lib/frameSync';
import OwnerNeonAuraFrame from './OwnerNeonAuraFrame';
import {resolveAvatarFrameId} from '../lib/ownerFrame';

const ownerCache=new Map<string,boolean>();
export function frameSource(frameId?:string|null){
 return frameArtworkFor(frameId);
}
export default function AvatarWithFrame({size=44,uri,name,userId,frameId,verified,verifiedBadgeSize,verifiedBadgeOffset}:{size?:number;uri?:string|null;name?:string|null;userId?:string|null;frameId?:string|null;verified?:boolean;verifiedBadgeSize?:number;verifiedBadgeOffset?:number}){
 const [resolved,setResolved]=useState<string>(frameId||getCachedFrame(userId));
 const [owner,setOwner]=useState<boolean>(!!(userId&&ownerCache.get(userId)));
 // Villogás-javítás (Ákos, 2027-01-01): amíg az adott userId-hez a profiles
 // sorból fel nem oldottuk a szerepet és a keretet, sem kép, sem keret nem
 // jelenhet meg — különben a Főoldalon pár pillanatra a régi profilkép és a
 // hozzá tartozó régi keret villan fel, mielőtt az aktuális megérkezik.
 // Betöltésig semleges helykitöltő látszik az aktuális dizájnban.
 // Ha a munkamenet-cache-ben már megvan a feloldott érték (pl. a Profil
 // képernyő után), az avatar azonnal, villogás nélkül megjelenik.
 const [ready,setReady]=useState<boolean>(!!frameId||(!!userId&&ownerCache.has(userId)&&hasFrameCache(userId)));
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
 // Keretváltáskor minden felmountolt avatar (feed, profil, komment)
 // azonnal az új keretet mutatja, régi cache nem maradhat egyik felületen sem.
 useEffect(()=>subscribeFrameChanges((changedUserId:string,value:string)=>{
  if(changedUserId===userId){setResolved(value);setReady(true);}
 }),[userId]);
 useEffect(()=>{
  let alive=true;
  if(frameId){setResolved(frameId);if(userId)setFrameForUser(userId,frameId);setReady(true);return;}
  // Azonosító nélkül nincs profiles-forrás: nem olvasunk helyi tárolóból
  // „találomra" keretet (ez villantotta fel a Főoldalon a régi keretet,
  // amíg a szerző adatai meg nem érkeztek), helykitöltő marad.
  if(!userId){setReady(false);return;}
  if(ownerCache.has(userId)&&hasFrameCache(userId)){setOwner(!!ownerCache.get(userId));setResolved(getCachedFrame(userId));setReady(true);return;}
  setReady(false);
  setResolved(getCachedFrame(userId));
  (async()=>{
   try{
    const [{data:auth},{data}]=await Promise.all([
     supabase.auth.getUser(),
     supabase.from('profiles').select('frame_id,role,username').eq('id',userId).maybeSingle(),
    ]);
    if(alive&&data){const value=isOwnerAccount((data as any)?.role,(data as any)?.username);ownerCache.set(userId,value);setOwner(value);}
    const own=auth.user?.id===userId;
    const local=own?await AsyncStorage.getItem(FRAME_SELECTED_KEY):null;
    const value=resolveFrameId((data as any)?.frame_id,local);
    setFrameForUser(userId,value);
    if(own&&value&&value!==local)await AsyncStorage.setItem(FRAME_SELECTED_KEY,value);
    if(alive){setResolved(value);setReady(true);}
   }catch{/* hiba esetén a kapott kép keret nélkül jelenik meg, régi keret sosem */
    if(alive)setReady(true);}
  })();
  return ()=>{alive=false;};
 },[userId,frameId]);
 // OWNER aktív slotja: az új neon aura keret lép a régi helyére minden
 // felületen; nem-OWNER owner_neon_aura ID-val sem viselheti (fallback: nincs).
 const effectiveFrameId=resolveAvatarFrameId(owner?'owner':null,resolved);
 const showOwnerFrame=effectiveFrameId==='owner_neon_aura';
 const source=showOwnerFrame?null:frameSource(effectiveFrameId);
 const frameSize=Math.round(size*1.69);
 return <View style={{width:size,height:size,alignItems:'center',justifyContent:'center',overflow:'visible'}}>
  {!ready?<View style={{width:size,height:size,borderRadius:size/2,backgroundColor:'#0D1326',borderWidth:1,borderColor:'#22315C'}}/>:
   effectiveUri?<Image source={{uri:effectiveUri}} style={{width:size,height:size,borderRadius:size/2}}/>:
   <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:'transparent',alignItems:'center',justifyContent:'center',overflow:'visible'}}>
    <Image source={productLogo} style={{width:size*0.92,height:size*0.92}} resizeMode="contain"/>
   </View>}
  {ready&&!!source&&<ExpoImage source={source as any} contentFit="contain" autoplay style={{position:'absolute',left:(size-frameSize)/2,top:(size-frameSize)/2,width:frameSize,height:frameSize,backgroundColor:'transparent'}}/>}
  {ready&&showOwnerFrame&&<OwnerNeonAuraFrame size={size}/>}
  {!!verified&&<View pointerEvents="none" accessibilityLabel="Ellenőrzött fiók" accessible style={{position:'absolute',right:-(verifiedBadgeOffset??2),bottom:-(verifiedBadgeOffset??2),zIndex:3}}><Ionicons name="verified-check" size={verifiedBadgeSize??Math.max(14,Math.round(size*0.34))}/></View>}
 </View>;
}
