import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, Image, View, Text, Easing } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { GiftEffectPlayer, GiftEffectPreloader as ExpoGiftEffectPreloader } from './GiftEffectPlayer';
import { getGiftEffectDuration } from '../lib/giftEffectQueue';

const artwork: Record<string, any> = {
 aether: require('../assets/gifts/aether.jpg'), prisma: require('../assets/gifts/prisma.jpg'),
 ignis: require('../assets/gifts/ignis.jpg'), velocity: require('../assets/gifts/velocity.jpg'),
 noctis: require('../assets/gifts/noctis.jpg'), nexus: require('../assets/gifts/nexus.jpg'),
};
export const animatedArtwork: Record<string, any> = {
 aether: require('../assets/gifts/animations/aether.webp'),
 prisma: require('../assets/gifts/animations/prisma.webp'),
 ignis: require('../assets/gifts/animations/ignis.webp'),
 velocity: require('../assets/gifts/animations/velocity.webp'),
 noctis: require('../assets/gifts/animations/noctis.webp'),
 nexus: require('../assets/gifts/animations/nexus.webp'),
};
const tapLikeArtwork = require('../assets/gifts/animations/tap-like.webp');
const positions: Record<string,{accent:string;rarity:string}> = {
 aether:{accent:'#C77DFF',rarity:'PREMIUM'},prisma:{accent:'#78DFFF',rarity:'PREMIUM'},
 ignis:{accent:'#FF8B42',rarity:'EPIC'},velocity:{accent:'#36B8FF',rarity:'EPIC'},
 noctis:{accent:'#A99AFF',rarity:'LEGENDARY'},nexus:{accent:'#D05CFF',rarity:'LEGENDARY'},
};

// Database gift IDs are UUIDs; resolve the visual asset from the stable gift name.
export function resolveGiftKey(id: string, name?: string) {
 const raw = (name || id || '').toLowerCase().trim().replace(/[^a-z]/g, '');
 const aliases: Record<string,string> = {
  aether:'aether',prisma:'prisma',ignis:'ignis',velocity:'velocity',noctis:'noctis',nexus:'nexus',
 };
 return aliases[raw] || (artwork[id] ? id : 'aether');
}

function Vector({id,size}:{id:string;size:number}) {
 if(id==='velocity') return <Svg width={size} height={size*.72} viewBox="0 0 180 130">
  <Defs><LinearGradient id="carPaint" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#F4E9FF"/><Stop offset=".35" stopColor="#B35BFF"/><Stop offset=".7" stopColor="#4934C9"/><Stop offset="1" stopColor="#32DFFF"/></LinearGradient></Defs>
  <Path d="M12 82 L28 73 L45 42 Q50 34 62 32 L119 31 Q130 32 139 46 L155 69 L169 78 L169 99 L12 99 Z" fill="#10152D" stroke="#64E8FF" strokeWidth="2.5"/>
  <Path d="M48 43 Q53 38 63 37 L116 37 Q125 38 132 49 L143 68 L34 68 Z" fill="url(#carPaint)" stroke="#E8C8FF" strokeWidth="2"/>
  <Path d="M66 41 L112 41 L128 65 L48 65 Z" fill="#101B3C" stroke="#7DEBFF" strokeWidth="1.5"/>
  <Path d="M17 79 L47 73 L139 73 L164 82 L158 91 L22 91 Z" fill="url(#carPaint)"/>
  <Path d="M19 79 L4 74 M23 88 L0 94 M145 77 L177 72" stroke="#C77DFF" strokeWidth="4" strokeLinecap="round"/>
  <Path d="M140 77 L165 77 L173 83 L145 84 Z" fill="#E8FBFF"/><Path d="M22 76 L42 73 L36 82 L17 83 Z" fill="#DDFBFF"/>
  <Circle cx="48" cy="96" r="15" fill="#080C1C" stroke="#A7F2FF" strokeWidth="4"/><Circle cx="48" cy="96" r="6" fill="#9E72FF"/>
  <Circle cx="139" cy="96" r="15" fill="#080C1C" stroke="#A7F2FF" strokeWidth="4"/><Circle cx="139" cy="96" r="6" fill="#9E72FF"/>
 </Svg>;
 if(id==='noctis') return <Svg width={size} height={size} viewBox="0 0 160 160">
  <Defs><LinearGradient id="wolfFur" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#F5E9FF"/><Stop offset=".4" stopColor="#A88BFF"/><Stop offset="1" stopColor="#39DDFB"/></LinearGradient></Defs>
  <Path d="M30 133 Q42 113 40 95 L25 71 L44 78 L55 49 L72 66 L94 54 L111 35 L119 66 L139 77 L125 91 Q130 110 115 129 L91 119 L78 141 L66 117 Z" fill="url(#wolfFur)" stroke="#E9D5FF" strokeWidth="2.5" strokeLinejoin="round"/>
  <Path d="M45 77 L39 39 L66 63 M102 61 L122 24 L120 73" fill="#7152C8" stroke="#DCCBFF" strokeWidth="3" strokeLinejoin="round"/>
  <Path d="M58 87 Q69 76 81 86 Q92 75 106 86 L99 105 Q81 116 64 104 Z" fill="#17112F"/>
  <Path d="M68 90 L77 91 M91 91 L100 89" stroke="#7DF5FF" strokeWidth="4" strokeLinecap="round"/>
  <Path d="M80 104 L87 104 L84 110 Z" fill="#F5D7FF"/><Path d="M72 115 Q84 123 96 114" fill="none" stroke="#E9D5FF" strokeWidth="2"/>
 </Svg>;
 return <Image source={artwork[id]||artwork.aether} resizeMode="contain" style={{width:size*.92,height:size*.92}}/>;
}

export function GiftArtwork({id,name,size=96}:{id:string;name?:string;size?:number}) {
 const key=resolveGiftKey(id,name), style=positions[key], pulse=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const a=Animated.loop(Animated.sequence([Animated.timing(pulse,{toValue:1,duration:1500,useNativeDriver:true}),Animated.timing(pulse,{toValue:0,duration:1500,useNativeDriver:true})]));a.start();return()=>a.stop();},[pulse]);
 return <Animated.View accessibilityRole="image" accessibilityLabel={style.rarity+' VORQYNE ajándék: '+key} style={{width:size,height:size,alignItems:'center',justifyContent:'center',transform:[{scale:pulse.interpolate({inputRange:[0,1],outputRange:[.985,1.035]})}],shadowColor:style.accent,shadowOpacity:.72,shadowRadius:size*.22,shadowOffset:{width:0,height:0},elevation:10}}>
  <Image source={artwork[key]} resizeMode="contain" style={{width:size*.92,height:size*.92}}/>
 </Animated.View>;
}

export function GiftEffect({
 id,
 name,
 quantity = 1,
 eventId,
 onDisplay,
 onError,
}: {
 id: string;
 name: string;
 quantity?: number;
 eventId?: string;
 onDisplay?: () => void;
 onError?: (message: string) => void;
}) {
 const giftKey = resolveGiftKey(id, name);
 const duration = getGiftEffectDuration(giftKey);
 const progress = useRef(new Animated.Value(0)).current;
 const accent = giftAccent(id, name);
 const startedRef = useRef(false);
 const car = giftKey === 'velocity';
 const vectorGift = false;

 const startEffect = useCallback(() => {
  if (startedRef.current) return;
  startedRef.current = true;
  progress.setValue(0);
  Animated.timing(progress, {
   toValue: 1,
   duration,
   easing: Easing.linear,
   useNativeDriver: true,
  }).start();
  onDisplay?.();
 }, [duration, onDisplay, progress]);

 useEffect(() => {
  startedRef.current = false;
  progress.setValue(0);
  return () => {
   progress.stopAnimation();
   startedRef.current = false;
  };
 }, [eventId, progress]);

 useEffect(() => {
  if (vectorGift) startEffect();
 }, [startEffect, vectorGift]);

 const fade = progress.interpolate({
  inputRange: [0, 0.08, 0.78, 1],
  outputRange: [0, 1, 1, 0],
 });
 const glowFade = progress.interpolate({
  inputRange: [0, 0.12, 0.72, 1],
  outputRange: [0, 0.34, 0.22, 0],
 });
 const motionStyle = car
  ? [
    { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-220, 230] }) },
    { scale: progress.interpolate({ inputRange: [0, 0.12, 0.8, 1], outputRange: [0.62, 1.08, 1, 0.65] }) },
   ]
  : [
    { translateY: progress.interpolate({ inputRange: [0, 0.34, 1], outputRange: [35, -3, -42] }) },
    { scale: progress.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0.65, 1.12, 1, 0.72] }) },
    { rotate: progress.interpolate({ inputRange: [0, 0.34, 0.65, 1], outputRange: ['-9deg', '0deg', '3deg', '-5deg'] }) },
   ];
 const glowTransform = car
  ? [
    { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-190, 210] }) },
    { scaleX: 1.35 },
   ]
  : [
    { scale: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1.12, 0.55] }) },
   ];

 return (
  <View
   pointerEvents="none"
   style={{
    width: '100%',
    height: 176,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
   }}
  >
   <Animated.View
    style={{
     position: 'absolute',
     width: car ? 210 : 150,
     height: car ? 8 : 110,
     borderRadius: 99,
     backgroundColor: accent,
     opacity: glowFade,
     shadowColor: accent,
     shadowOpacity: 0.55,
     shadowRadius: 20,
     elevation: 8,
     transform: glowTransform,
    }}
   />
   <Animated.View
    style={{
     alignItems: 'center',
     justifyContent: 'center',
     opacity: fade,
     transform: motionStyle,
    }}
   >
    {vectorGift ? (
     <Vector id={giftKey} size={car ? 190 : 148} />
    ) : (
     <GiftEffectPlayer
      source={animatedArtwork[giftKey]}
      eventId={eventId || giftKey}
      accessibilityLabel={name + ' animált VORQYNE ajándék'}
      onDisplay={startEffect}
      onError={onError}
      durationMs={duration}
     />
    )}
   </Animated.View>
   {giftKey === 'noctis' ? (
    <Animated.View
     style={{
      position: 'absolute',
      top: 14,
      width: 190,
      height: 70,
      borderTopWidth: 2,
      borderColor: '#C4B5FD',
      borderRadius: 100,
      opacity: glowFade,
      transform: [
       { scaleX: progress.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.2] }) },
      ],
     }}
    />
   ) : null}
   <Animated.View
    style={{
     position: 'absolute',
     bottom: 1,
     alignItems: 'center',
     opacity: fade,
    }}
   >
    <Text
     style={{
      color: 'white',
      fontSize: 12,
      fontWeight: '900',
      letterSpacing: 2,
      textShadowColor: accent,
      textShadowRadius: 12,
     }}
    >
     {name.toUpperCase()} {quantity > 1 ? '×' + quantity : ''}
    </Text>
    <Text
     style={{
      color: accent,
      fontSize: 8,
      fontWeight: '900',
      letterSpacing: 2,
      marginTop: 3,
     }}
    >
     VORQYNE LIVE GIFT
    </Text>
   </Animated.View>
  </View>
 );
}
export function GiftAnimationPreloader({giftName,onReady,onError}:{giftName:string;onReady?:(info:{isAnimated:boolean;width:number;height:number})=>void;onError?:(message:string)=>void}) {
 const source = giftName === 'tap-like' ? tapLikeArtwork : animatedArtwork[resolveGiftKey(giftName, giftName)];
 return <ExpoGiftEffectPreloader source={source} onReady={onReady} onError={onError}/>;
}

export function LiveTapLikeArtwork({size=116}:{size?:number}) {
 return <ExpoImage source={tapLikeArtwork} autoplay cachePolicy="memory-disk" transition={0} contentFit="contain" style={{width:size,height:size}} accessibilityLabel="VORQYNE LIVE kedvelés animáció"/>;
}
export function giftAccent(id:string,name?:string){return positions[resolveGiftKey(id,name)]?.accent??'#C77DFF';}
export function giftRarity(id:string,name?:string){return positions[resolveGiftKey(id,name)]?.rarity??'PREMIUM';}
