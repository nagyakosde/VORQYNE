import React,{useEffect,useRef,useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Alert,ActivityIndicator,Linking} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {C} from '@/lib/theme';
import {BrandMark} from '@/components/Brand';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';
const field={height:52,borderRadius:14,borderWidth:1,borderColor:'#51456B',backgroundColor:'#0C1220',paddingHorizontal:15,color:C.white,marginBottom:11,fontSize:14} as const;

export default function ResetPassword(){
 const params=useLocalSearchParams<{code?:string;access_token?:string;refresh_token?:string;token_hash?:string;type?:string}>();
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const [loading,setLoading]=useState(false);
 const [ready,setReady]=useState(false);
 const processed=useRef(new Set<string>());

 async function acceptValues(values:URLSearchParams){
  const code=values.get('code');
  const accessToken=values.get('access_token');
  const refreshToken=values.get('refresh_token');
  const tokenHash=values.get('token_hash');
  const type=values.get('type');
  const key=code||tokenHash||(accessToken&&refreshToken?accessToken+':'+refreshToken:'');
  if(!key||processed.current.has(key))return;
  processed.current.add(key);
  try{
   if(code){
    const {error}=await supabase.auth.exchangeCodeForSession(code);
    if(error)throw error;
   }else if(tokenHash&&type==='recovery'){
    const {error}=await supabase.auth.verifyOtp({token_hash:tokenHash,type:'recovery'});
    if(error)throw error;
   }else if(accessToken&&refreshToken){
    const {error}=await supabase.auth.setSession({access_token:accessToken,refresh_token:refreshToken});
    if(error)throw error;
   }else{
    processed.current.delete(key);
    return;
   }
   setReady(true);
  }catch(error){
   processed.current.delete(key);
   Alert.alert('Érvénytelen vagy lejárt hivatkozás',error instanceof Error?error.message:'Kérj új jelszó-visszaállító e-mailt.');
  }
 }

 async function acceptUrl(url:string|null){
  if(!url)return;
  try{
   const parsed=new URL(url);
   const values=new URLSearchParams(parsed.search);
   const hash=parsed.hash.startsWith('#')?parsed.hash.slice(1):parsed.hash;
   const hashValues=new URLSearchParams(hash);
   hashValues.forEach((value,key)=>{if(!values.has(key))values.set(key,value);});
   await acceptValues(values);
  }catch(error){
   Alert.alert('Érvénytelen hivatkozás',error instanceof Error?error.message:'Nem sikerült feldolgozni a visszaállító linket.');
  }
 }

 useEffect(()=>{
  const values=new URLSearchParams();
  const entries:{[key:string]:string|undefined}={
   code:Array.isArray(params.code)?params.code[0]:params.code,
   access_token:Array.isArray(params.access_token)?params.access_token[0]:params.access_token,
   refresh_token:Array.isArray(params.refresh_token)?params.refresh_token[0]:params.refresh_token,
   token_hash:Array.isArray(params.token_hash)?params.token_hash[0]:params.token_hash,
   type:Array.isArray(params.type)?params.type[0]:params.type,
  };
  Object.entries(entries).forEach(([key,value])=>{if(value)values.set(key,value);});
  void acceptValues(values);
  void Linking.getInitialURL().then(acceptUrl);
  const sub=Linking.addEventListener('url',event=>{void acceptUrl(event.url);});
  const {data}=supabase.auth.onAuthStateChange(event=>{
   if(event==='PASSWORD_RECOVERY')setReady(true);
  });
  return()=>{sub.remove();data.subscription.unsubscribe();};
 },[params.code,params.access_token,params.refresh_token,params.token_hash,params.type]);

 async function save(){
  if(password.length<8){Alert.alert('Túl rövid jelszó','Az új jelszó legalább 8 karakter legyen.');return;}
  if(password!==confirm){Alert.alert('Nem egyeznek','A két jelszó nem ugyanaz.');return;}
  setLoading(true);
  try{
   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;
   Alert.alert('Sikeres jelszócsere','Most már be tudsz jelentkezni az új jelszavaddal.',[{text:'Bejelentkezés',onPress:async()=>{await supabase.auth.signOut();router.replace('/login');}}]);
  }catch(error){
   Alert.alert('Nem sikerült a jelszócsere',error instanceof Error?error.message:'Nyisd meg újra a visszaállító e-mailben kapott hivatkozást.');
  }finally{setLoading(false);}
 }

 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.replace('/login')} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Bejelentkezés</Text></TouchableOpacity>
  <View style={{alignItems:'center',marginTop:22,marginBottom:20}}><BrandMark size={70}/></View>
  <H title="Új jelszó megadása" sub={ready?'Adj meg egy új, legalább 8 karakteres jelszót.':'A visszaállító hivatkozás ellenőrzése folyamatban. Ha nem aktiválódik, kérj új visszaállító e-mailt.'}/>
  <GlassCard>
   {ready?<><TextInput value={password} onChangeText={setPassword} placeholder="Új jelszó" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/><TextInput value={confirm} onChangeText={setConfirm} placeholder="Új jelszó megerősítése" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/>{loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="JELSZÓ MENTÉSE" onPress={save} icon="check"/>}</>:<ActivityIndicator color={C.purple} style={{padding:18}}/>}
  </GlassCard>
 </Screen></SafeAreaView>;
}