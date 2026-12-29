import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Animated,Platform,StatusBar,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router} from 'expo-router';
import * as Updates from 'expo-updates';
import {VideoView,useVideoPlayer} from 'expo-video';
import {vorqyneLoadingVideo} from './components/LoadingVideo';
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
const MIN_LOADING_MS=10000;
const timeout=<T,>(promise:Promise<T>,ms:number)=>Promise.race<T|null>([promise,new Promise<null>(resolve=>setTimeout(()=>resolve(null),ms))]);
export default function StartupScreen(){
 const {width}=useWindowDimensions(); const [step,setStep]=useState(0); const wave=useRef(new Animated.Value(0)).current; const player=useVideoPlayer(vorqyneLoadingVideo as any,instance=>{instance.loop=true;instance.muted=false;instance.volume=1;instance.play();});
 useEffect(()=>{const a=Animated.loop(Animated.sequence([Animated.timing(wave,{toValue:1,duration:2300,useNativeDriver:true}),Animated.timing(wave,{toValue:0,duration:2300,useNativeDriver:true})]));a.start();return()=>a.stop();},[wave]);
 useEffect(()=>{let active=true;const started=Date.now();
  const launch=async()=>{try{setStep(0);await wait(200);if(!active)return;
   if(Platform.OS==='android'&&Updates.isEnabled){setStep(1);const update=await timeout(Updates.checkForUpdateAsync(),15000);if(!active)return;
    if(update?.isAvailable){setStep(2);const fetched=await timeout(Updates.fetchUpdateAsync(),60000);if(!active)return;
     if(fetched?.isNew){setStep(3);await wait(Math.max(250,MIN_LOADING_MS-(Date.now()-started)));void Updates.reloadAsync().catch(e=>{console.warn('VORQYNE reload',e);if(active)router.replace('/welcome');});return;}
    }
   }
  }catch(e){console.warn('VORQYNE update check',e);}
  if(!active)return;setStep(3);await wait(Math.max(350,MIN_LOADING_MS-(Date.now()-started)));if(active)router.replace('/welcome');
  };void launch();return()=>{active=false;};
 },[]);
 const tx=wave.interpolate({inputRange:[0,1],outputRange:[-width*.12,width*.12]});
 const labels=['Kapcsolat ellenőrzése','Legújabb verzió keresése','Frissítés letöltése (ha szükséges)','Alkalmazás indítása'];
 return <SafeAreaView style={{flex:1,backgroundColor:'#000'}}><StatusBar hidden/>
 <VideoView player={player} style={{position:'absolute',top:0,left:0,right:0,bottom:0}} contentFit="cover" nativeControls={false}/>
 <View pointerEvents="none" style={{position:'absolute',left:24,right:24,bottom:34,alignItems:'center',backgroundColor:'#05030D99',borderRadius:24,paddingHorizontal:20,paddingVertical:16}}>
 <ActivityIndicator size="small" color="#F02DBD"/>
 <Text style={{color:'#FBF8FF',fontSize:15,fontWeight:'900',marginTop:8}}>Betöltés...</Text>
 <Text style={{color:'#D8CCE8',fontSize:11,textAlign:'center',marginTop:4,marginBottom:12}}>Alkalmazás ellenőrzése és frissítés keresése...</Text>
 <View style={{width:'100%',maxWidth:310,gap:9}}>{labels.map((label,i)=>{const done=i<step,active=i===step;return <View key={label} style={{flexDirection:'row',alignItems:'center',gap:10}}><View style={{width:21,height:21,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:done?'#E92ABF':'transparent',borderWidth:done?0:1.5,borderColor:active?'#F044C8':'#8B7AA8'}}>{done?<Ionicons name="checkmark" size={13} color="white"/>:active?<ActivityIndicator size="small" color="#F044C8"/>:null}</View><Text style={{color:done||active?'#F7F1FF':'#C4B8D6',fontSize:11,fontWeight:active?'800':'500'}}>{label}</Text></View>})}</View>
 <Text style={{color:'#B9A8CC',fontSize:8,letterSpacing:2,marginTop:12}}>CREATE · CONNECT · INSPIRE</Text></View>
 </SafeAreaView>;
}
