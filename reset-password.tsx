import React,{useCallback,useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Linking,SafeAreaView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {router} from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {C} from '@/lib/theme';
import {BrandMark,Wordmark} from '@/components/Brand';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';

const field={height:54,borderRadius:14,borderWidth:1,borderColor:'#51456B',backgroundColor:'#0C1220',paddingHorizontal:15,color:C.white,marginBottom:13,fontSize:15} as const;

type ScreenState='checking'|'waiting'|'ready'|'saving';

function readParams(url:string){
 const parsed=new URL(url);
 const query=new URLSearchParams(parsed.search);
 const hash=new URLSearchParams(parsed.hash.startsWith('#')?parsed.hash.slice(1):parsed.hash);
 const get=(key:string)=>query.get(key)??hash.get(key);
 return {
  code:get('code'),
  tokenHash:get('token_hash'),
  accessToken:get('access_token'),
  refreshToken:get('refresh_token'),
  type:get('type')
 };
}

export default function ResetPassword(){
 const [status,setStatus]=useState<ScreenState>('checking');
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const handledUrls=useRef(new Set<string>());

 const processUrl=useCallback(async(url:string)=>{
  if(handledUrls.current.has(url))return;
  handledUrls.current.add(url);
  try{
   const params=readParams(url);
   if(params.code){
    const {error}=await supabase.auth.exchangeCodeForSession(params.code);
    if(error)throw error;
   }else if(params.tokenHash){
    const {error}=await supabase.auth.verifyOtp({token_hash:params.tokenHash,type:'recovery'});
    if(error)throw error;
   }else if(params.accessToken&&params.refreshToken){
    const {error}=await supabase.auth.setSession({access_token:params.accessToken,refresh_token:params.refreshToken});
    if(error)throw error;
   }else{
    return;
   }
   const {data,error}=await supabase.auth.getSession();
   if(error)throw error;
   if(!data.session)throw new Error('A visszaállító hivatkozás nem hozott létre munkamenetet.');
   setStatus('ready');
  }catch(error){
   setStatus('waiting');
   Alert.alert('A hivatkozás nem érvényes',error instanceof Error?error.message:'A link lejárt vagy már felhasználták. Kérj újat.');
  }
 },[]);

 useEffect(()=>{
  let active=true;
  const subscription=Linking.addEventListener('url',event=>{void processUrl(event.url);});
  (async()=>{
   try{
    const initialUrl=await Linking.getInitialURL();
    if(initialUrl){await processUrl(initialUrl);return;}
    const {data,error}=await supabase.auth.getSession();
    if(error)throw error;
    if(active)setStatus(data.session?'ready':'waiting');
   }catch{
    if(active)setStatus('waiting');
   }
  })();
  return ()=>{active=false;subscription.remove();};
 },[processUrl]);

 async function savePassword(){
  if(password.length<8){Alert.alert('Túl rövid jelszó','Az új jelszó legalább 8 karakter legyen.');return;}
  if(password!==confirm){Alert.alert('Nem egyeznek','A két jelszó nem ugyanaz.');return;}
  setStatus('saving');
  try{
   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;
   await supabase.auth.signOut();
   Alert.alert('Sikeres jelszócsere','A jelszavad megváltozott. Most már bejelentkezhetsz az új jelszavaddal.',[
    {text:'Bejelentkezés',onPress:()=>router.replace('/login')}
   ]);
  }catch(error){
   setStatus('ready');
   Alert.alert('Nem sikerült a jelszócsere',error instanceof Error?error.message:'Próbáld újra.');
  }
 }

 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.replace('/login')} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}>
   <Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Bejelentkezés</Text>
  </TouchableOpacity>
  <View style={{alignItems:'center',marginTop:22,marginBottom:20}}><BrandMark size={70}/><View style={{marginTop:6}}><Wordmark small/></View></View>
  <H title="Új jelszó megadása" sub="A visszaállító hivatkozás ellenőrzése után itt adhatsz meg új jelszót."/>
  {status==='ready'||status==='saving'?<GlassCard>
   <TextInput value={password} onChangeText={setPassword} placeholder="Új jelszó (legalább 8 karakter)" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/>
   <TextInput value={confirm} onChangeText={setConfirm} placeholder="Új jelszó megerősítése" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/>
   {status==='saving'?<ActivityIndicator color={C.purple}/>:<GlowButton title="ÚJ JELSZÓ MENTÉSE" onPress={savePassword} icon="check"/>}
  </GlassCard>:<GlassCard>
   <View style={{alignItems:'center',paddingVertical:16,gap:12}}>
    {status==='checking'?<ActivityIndicator color={C.purple} size="large"/>:<Ionicons name="mail-outline" size={34} color={C.cyan}/>}
    <Text style={{color:C.white,textAlign:'center',lineHeight:22}}>
     {status==='checking'?'A visszaállító hivatkozás ellenőrzése…':'Nyisd meg a VORQYNE jelszó-visszaállító e-mailjét ezen a telefonon, majd koppints a benne lévő hivatkozásra. Ha a link lejárt, kérj újat.'}
    </Text>
   </View>
   <GlowButton title="ÚJ VISSZAÁLLÍTÓ LINK KÉRÉSE" onPress={()=>router.replace('/forgot-password')} icon="mail"/>
  </GlassCard>}
 </Screen></SafeAreaView>;
}
