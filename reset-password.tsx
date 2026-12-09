import React,{useEffect,useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Alert,ActivityIndicator,Linking} from 'react-native';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {C} from '@/lib/theme';
import {BrandMark} from '@/components/Brand';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';
const field={height:52,borderRadius:14,borderWidth:1,borderColor:'#51456B',backgroundColor:'#0C1220',paddingHorizontal:15,color:C.white,marginBottom:11,fontSize:14} as const;
export default function ResetPassword(){
 const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [loading,setLoading]=useState(false);const [ready,setReady]=useState(false);
 useEffect(()=>{
  let active=true;
  async function acceptUrl(url:string|null){
   if(!url)return;
   try{
    const parsed=new URL(url);
    const code=parsed.searchParams.get('code');
    if(code){
     const {error}=await supabase.auth.exchangeCodeForSession(code);
     if(error)throw error;
     if(active)setReady(true);
     return;
    }
    const hash=url.includes('#')?url.split('#')[1]:'';
    const params=new URLSearchParams(hash);
    const access_token=params.get('access_token');const refresh_token=params.get('refresh_token');
    if(access_token&&refresh_token){
     const {error}=await supabase.auth.setSession({access_token,refresh_token});
     if(error)throw error;
     if(active)setReady(true);
    }
   }catch(e){if(active)Alert.alert('Érvénytelen hivatkozás',e instanceof Error?e.message:'Kérj új jelszó-visszaállító e-mailt.');}
  }
  void Linking.getInitialURL().then(acceptUrl);
  const sub=Linking.addEventListener('url',event=>{void acceptUrl(event.url);});
  const {data}=supabase.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY'&&active)setReady(true);});
  void supabase.auth.getSession().then(({data})=>{if(data.session&&active)setReady(true);});
  return()=>{active=false;sub.remove();data.subscription.unsubscribe();};
 },[]);
 async function save(){
  if(password.length<8){Alert.alert('Túl rövid jelszó','Az új jelszó legalább 8 karakter legyen.');return;}
  if(password!==confirm){Alert.alert('Nem egyeznek','A két jelszó nem ugyanaz.');return;}
  setLoading(true);
  try{
   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;
   Alert.alert('Sikeres jelszócsere','Most már be tudsz jelentkezni az új jelszavaddal.',[{text:'Bejelentkezés',onPress:async()=>{await supabase.auth.signOut();router.replace('/login');}}]);
  }catch(e){Alert.alert('Nem sikerült a jelszócsere',e instanceof Error?e.message:'Nyisd meg újra a visszaállító e-mailben kapott hivatkozást.');}
  finally{setLoading(false);}
 }
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.replace('/login')} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Bejelentkezés</Text></TouchableOpacity>
  <View style={{alignItems:'center',marginTop:22,marginBottom:20}}><BrandMark size={70}/></View>
  <H title="Új jelszó megadása" sub={ready?'Adj meg egy új, legalább 8 karakteres jelszót.':'Nyisd meg a VORQYNE jelszó-visszaállító e-mailjében kapott hivatkozást ezen a telefonon.'}/>
  <GlassCard>
   {ready?<><TextInput value={password} onChangeText={setPassword} placeholder="Új jelszó" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/><TextInput value={confirm} onChangeText={setConfirm} placeholder="Új jelszó megerősítése" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/>{loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="JELSZÓ MENTÉSE" onPress={save} icon="check"/>}</>:<Text style={{color:C.muted,textAlign:'center',lineHeight:21}}>Ha már megnyitottad a levelet, de ez a képernyő nem aktiválódik, kérj új visszaállító e-mailt.</Text>}
  </GlassCard>
 </Screen></SafeAreaView>;
}