import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, Image, View, Text, Easing, useWindowDimensions } from 'react-native';
import { GiftEffectPlayer, GiftEffectPreloader as ExpoGiftEffectPreloader } from './GiftEffectPlayer';
import { Image as ExpoImage } from 'expo-image';
import { getGiftEffectDuration } from '../lib/giftEffectQueue';
import { normalGiftArtwork } from './NormalGiftArtwork';

const artwork: Record<string, any> = {
 ...normalGiftArtwork,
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
 'neon-rozsa':{accent:'#FF4FD8',rarity:'NORMÁL'},'csillagpor-kave':{accent:'#FFC65C',rarity:'NORMÁL'},
 'holdfeny-lufi':{accent:'#FFD98A',rarity:'NORMÁL'},szivfeny:{accent:'#FF5C9E',rarity:'NORMÁL'},
 tapsvihar:{accent:'#FFB84D',rarity:'NORMÁL'},'konfetti-agyu':{accent:'#4DD8FF',rarity:'NORMÁL'},
 'neon-mikrofon':{accent:'#B26BFF',rarity:'NORMÁL'},fenykorona:{accent:'#FFD166',rarity:'NORMÁL'},
 aether:{accent:'#C77DFF',rarity:'PREMIUM'},prisma:{accent:'#78DFFF',rarity:'PREMIUM'},
 ignis:{accent:'#FF8B42',rarity:'EPIC'},velocity:{accent:'#36B8FF',rarity:'EPIC'},
 noctis:{accent:'#A99AFF',rarity:'LEGENDARY'},nexus:{accent:'#D05CFF',rarity:'LEGENDARY'},
};

// Database gift IDs are UUIDs; resolve the visual asset from the stable gift name.
export function resolveGiftKey(id: string, name?: string) {
 if (id && artwork[id]) return id;
 const raw = (name || id || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^a-z]/g, '');
 const aliases: Record<string,string> = {
  neonrozsa:'neon-rozsa',csillagporkave:'csillagpor-kave',holdfenylufi:'holdfeny-lufi',szivfeny:'szivfeny',
  tapsvihar:'tapsvihar',konfettiagyu:'konfetti-agyu',neonmikrofon:'neon-mikrofon',fenykorona:'fenykorona',
  aether:'aether',prisma:'prisma',ignis:'ignis',velocity:'velocity',noctis:'noctis',nexus:'nexus',
 };
 return aliases[raw] || (artwork[id] ? id : 'aether');
}

export function isNormalGift(id: string, name?: string) {
 return resolveGiftKey(id, name) in normalGiftArtwork;
}

export function GiftArtwork({id,name,size=96,assetUrl,rarity}:{id:string;name?:string;size?:number;assetUrl?:string|null;rarity?:string}) {
 const key=resolveGiftKey(id,name), style=positions[key] ?? {accent:'#C77DFF',rarity:(rarity||'basic').toUpperCase()};
 if (assetUrl) return <View accessibilityRole="image" accessibilityLabel={style.rarity+' VORQYNE ajándék: '+(name||id)} style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}><Image source={{uri:assetUrl}} resizeMode="contain" style={{width:size*.92,height:size*.92}}/></View>;
 return <View accessibilityRole="image" accessibilityLabel={style.rarity+' VORQYNE ajándék: '+key} style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}>
  <Image source={artwork[key]} resizeMode="contain" style={{width:size*.92,height:size*.92}}/>
 </View>;
}

export function GiftEffect({
 id,
 name,
 quantity = 1,
 eventId,
 assetUrl,
 rarity,
 onDisplay,
 onError,
}: {
 id: string;
 name: string;
 quantity?: number;
 eventId?: string;
 assetUrl?: string | null;
 rarity?: string;
 onDisplay?: () => void;
 onError?: (message: string) => void;
}) {
 const giftKey = resolveGiftKey(id, name);
 const duration = getGiftEffectDuration(giftKey);
 const progress = useRef(new Animated.Value(0)).current;
 const accent = giftAccent(id, name);
 const startedRef = useRef(false);
 const [playerFailed, setPlayerFailed] = React.useState(false);
 const car = giftKey === 'velocity';
 const { width: screenWidth, height: screenHeight } = useWindowDimensions();
 const isNexus = giftKey === 'nexus';
 const isEpic = giftKey === 'ignis' || giftKey === 'velocity' || giftKey === 'noctis';
 const isNormal = giftKey in normalGiftArtwork || rarity === 'basic' || !!assetUrl;
 const stageWidth = isNexus ? Math.min(screenWidth, screenHeight * 0.52) : Math.min(screenWidth - 24, isEpic ? 268 : 224);
 const stageHeight = isNexus ? Math.min(screenHeight * 0.84, stageWidth * 16 / 9) : stageWidth;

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
  setPlayerFailed(false);
  progress.setValue(0);
  return () => {
   progress.stopAnimation();
   startedRef.current = false;
  };
 }, [eventId, progress]);


 const fade = progress.interpolate({
  inputRange: [0, 0.08, 0.78, 1],
  outputRange: [0, 1, 1, 0],
 });
 const glowFade = progress.interpolate({
  inputRange: [0, 0.12, 0.72, 1],
  outputRange: [0, 0.34, 0.22, 0],
 });
 const motionStyle = isNexus
  ? [
    { translateY: progress.interpolate({ inputRange: [0, 0.25, 1], outputRange: [18, 0, -18] }) },
    { scale: progress.interpolate({ inputRange: [0, 0.25, 0.8, 1], outputRange: [0.94, 1.015, 1, 0.96] }) },
   ]
  : car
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
    height: stageHeight + 34,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
   }}
  >
   <Animated.View
    style={{
     position: 'absolute',
     width: car ? Math.min(280, stageWidth * 0.92) : stageWidth * 0.68,
     height: car ? 8 : stageHeight * 0.5,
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
    {isNormal || playerFailed ? <Animated.View style={{width:stageWidth,height:stageHeight,alignItems:'center',justifyContent:'center',transform:[{scale:progress.interpolate({inputRange:[0,0.18,0.55,0.82,1],outputRange:[0.55,1.18,1.02,1.12,0.72]})},{rotate:progress.interpolate({inputRange:[0,0.35,0.7,1],outputRange:['-8deg','4deg','-3deg','6deg']})},{translateY:progress.interpolate({inputRange:[0,0.4,1],outputRange:[42,-18,-58]})}]}}><View style={{position:'absolute',width:stageWidth*0.82,height:stageHeight*0.82,borderRadius:999,borderWidth:2,borderColor:accent,opacity:0.72,shadowColor:accent,shadowOpacity:0.9,shadowRadius:28,elevation:12}}/><View style={{position:'absolute',width:stageWidth*0.62,height:stageHeight*0.62,borderRadius:999,borderWidth:1,borderColor:'#FFFFFF',opacity:0.5,transform:[{rotate:'24deg'}]}}/><Image source={assetUrl ? {uri:assetUrl} : artwork[giftKey]} resizeMode="contain" style={{width:stageWidth*0.92,height:stageHeight*0.92,borderRadius:isNormal?0:28}} accessibilityLabel={name + ' VORQYNE ajándék'} onLoad={startEffect}/></Animated.View> : <GiftEffectPlayer
     source={animatedArtwork[giftKey]}
     eventId={eventId || giftKey}
     accessibilityLabel={name + ' animált VORQYNE ajándék'}
     onDisplay={startEffect}
     onError={message => { setPlayerFailed(true); startEffect(); }}
     durationMs={duration}
     width={stageWidth}
     height={stageHeight}
    />}
   </Animated.View>
   <Animated.View
    style={{
     position: 'absolute',
     bottom: 1,
     paddingHorizontal: 14,
     paddingVertical: 6,
     borderRadius: 999,
     backgroundColor: 'rgba(5,3,18,0.58)',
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
export function GiftAnimationPreloader({giftName,onReady,onError,onTimeout}:{giftName:string;onReady?:(info:{isAnimated:boolean;width:number;height:number})=>void;onError?:(message:string)=>void;onTimeout?:()=>void}) {
 const key = resolveGiftKey(giftName, giftName);
 const source = giftName === 'tap-like' ? tapLikeArtwork : (normalGiftArtwork[key] ?? animatedArtwork[key]);
 return <ExpoGiftEffectPreloader source={source} onReady={onReady} onError={onError} onTimeout={onTimeout}/>;
}

export function LiveTapLikeArtwork({size=116}:{size?:number}) {
 return <ExpoImage source={tapLikeArtwork} contentFit="contain" autoplay style={{width:size,height:size}} accessibilityLabel="VORQYNE LIVE kedvelés animáció"/>;
}
export function giftAccent(id:string,name?:string){return positions[resolveGiftKey(id,name)]?.accent??'#C77DFF';}
export function giftRarityLabel(id:string,name?:string,rarity?:string){return positions[resolveGiftKey(id,name)]?.rarity ?? (rarity||'basic').toUpperCase();}
export function giftRarity(id:string,name?:string,rarity?:string){return positions[resolveGiftKey(id,name)]?.rarity ?? (rarity ? rarity.toUpperCase().replace('BASIC','NORMÁL') : 'NORMÁL');}
