import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Animated,Platform,StatusBar,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import * as Updates from 'expo-updates';
import {BrandMark,Wordmark} from './Brand';
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
const timeout=<T,>(promise:Promise<T>,ms:number)=>Promise.race<T|null>([promise,new Promise<null>(resolve=>setTimeout(()=>resolve(null),ms))]);
export default function StartupScreen(){
 const {width}=useWindowDimensions(); const [step,setStep]=useState(0); const wave=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const a=Animated.loop(Animated.sequence([Animated.timing(wave,{toValue:1,duration:2300,useNativeDriver:true}),Animated.timing(wave,{toValue:0,duration:2300,useNativeDriver:true})]));a.start();return()=>a.stop();},[wave]);
 useEffect(()=>{let active=true;const started=Date.now();
  const launch=async()=>{try{setStep(0);await wait(200);if(!active)return;
   if(Platform.OS==='android'&&Updates.isEnabled){setStep(1);const update=await timeout(Updates.checkForUpdateAsync(),15000);if(!active)return;
    if(update?.isAvailable){setStep(2);const fetched=await timeout(Updates.fetchUpdateAsync(),60000);if(!active)return;
     if(fetched?.isNew){setStep(3);await wait(250);void Updates.reloadAsync().catch(e=>{console.warn('VORQYNE reload',e);if(active)router.replace('/welcome');});return;}
    }
   }
  }catch(e){console.warn('VORQYNE update check',e);}
  if(!active)return;setStep(3);await wait(Math.max(350,1400-(Date.now()-started)));if(active)router.replace('/welcome');
  };void launch();return()=>{active=false;};
 },[]);
 const tx=wave.interpolate({inputRange:[0,1],outputRange:[-width*.12,width*.12]});
 const labels=['Kapcsolat ellenőrzése','Legújabb verzió keresése','Frissítés letöltése (ha szükséges)','Alkalmazás indítása'];
 return <SafeAreaView style={{flex:1,backgroundColor:'#05030D'}}><StatusBar hidden/><LinearGradient colors={['#080413','#090719','#03040D']} locations={[0,.56,1]} style={{flex:1,overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
 <Animated.View pointerEvents="none" style={{position:'absolute',top:'21%',left:-width*.35,width:width*1.7,height:125,borderTopWidth:2,borderTopColor:'#C83BFFAA',borderTopLeftRadius:180,borderTopRightRadius:180,transform:[{rotate:'-13deg'},{translateX:tx}],shadowColor:'#E629D1',shadowOpacity:.8,shadowRadius:18}}/>
 <Animated.View pointerEvents="none" style={{position:'absolute',bottom:'13%',left:-width*.28,width:width*1.6,height:120,borderBottomWidth:2,borderBottomColor:'#276BFFAA',borderBottomLeftRadius:180,borderBottomRightRadius:180,transform:[{rotate:'-8deg'},{translateX:Animated.multiply(tx,-.8)}],shadowColor:'#277BFF',shadowOpacity:.8,shadowRadius:18}}/>
 <View style={{width:'100%',alignItems:'center',paddingHorizontal:28}}><View style={{alignItems:'center',marginBottom:18}}><View style={{marginBottom:14}}><BrandMark size={104}/></View><Wordmark/></View>
 <View style={{width:52,height:52,alignItems:'center',justifyContent:'center',marginTop:16,marginBottom:14}}><ActivityIndicator size="large" color="#F02DBD"/></View>
 <Text style={{color:'#FBF8FF',fontSize:17,fontWeight:'900'}}>Betöltés...</Text><Text style={{color:'#BEB2D2',fontSize:12,textAlign:'center',lineHeight:18,marginTop:8,marginBottom:26}}>Alkalmazás ellenőrzése és frissítés keresése...</Text>
 <View style={{width:'100%',maxWidth:310,gap:14}}>{labels.map((label,i)=>{const done=i<step,active=i===step;return <View key={label} style={{flexDirection:'row',alignItems:'center',gap:12}}><View style={{width:23,height:23,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:done?'#E92ABF':'transparent',borderWidth:done?0:1.5,borderColor:active?'#F044C8':'#65527F'}}>{done?<Ionicons name="checkmark" size={14} color="white"/>:active?<ActivityIndicator size="small" color="#F044C8"/>:null}</View><Text style={{color:done||active?'#F7F1FF':'#A69AB8',fontSize:12,fontWeight:active?'800':'500'}}>{label}</Text></View>})}</View></View>
 <Text style={{position:'absolute',bottom:15,color:'#756786',fontSize:9,letterSpacing:2}}>CREATE · CONNECT · INSPIRE</Text></LinearGradient></SafeAreaView>;
}