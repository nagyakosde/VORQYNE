import React,{useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Alert,ActivityIndicator} from 'react-native';
import {router} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {C} from '@/lib/theme';
import {BrandMark} from '@/components/Brand';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';

const field={height:54,borderRadius:14,borderWidth:1,borderColor:'#51456B',backgroundColor:'#0C1220',paddingHorizontal:15,color:C.white,marginBottom:13,fontSize:15} as const;

type Step='email'|'code'|'password';

export default function ForgotPassword(){
 const [step,setStep]=useState<Step>('email');
 const [email,setEmail]=useState('');
 const [code,setCode]=useState('');
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const [loading,setLoading]=useState(false);
 const clean=email.trim().toLowerCase();

 async function sendCode(){
  if(!clean||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(clean)){
   Alert.alert('Ellenőrizd az e-mail címet','Adj meg egy érvényes e-mail címet.');return;
  }
  setLoading(true);
  try{
   const {error}=await supabase.auth.resetPasswordForEmail(clean);
   if(error)throw error;
   setStep('code');
   Alert.alert('Ellenőrizd az e-mailjeidet','Ha a címhez VORQYNE-fiók tartozik, elküldtük a 6 számjegyű visszaállító kódot.');
  }catch(error){
   Alert.alert('Nem sikerült elküldeni',error instanceof Error?error.message:'Ismeretlen hiba történt.');
  }finally{setLoading(false);}
 }

 async function verifyCode(){
  const token=code.replace(/\\s/g,'');
  if(!/^\\d{6}$/.test(token)){
   Alert.alert('Hibás kód','A 6 számjegyű e-mail-kódot írd be.');return;
  }
  setLoading(true);
  try{
   const {error}=await supabase.auth.verifyOtp({email:clean,token,type:'recovery'});
   if(error)throw error;
   setStep('password');
  }catch(error){
   Alert.alert('A kód nem érvényes',error instanceof Error?error.message:'Lejárt vagy hibás kód. Kérj új kódot.');
  }finally{setLoading(false);}
 }

 async function savePassword(){
  if(password.length<8){Alert.alert('Túl rövid jelszó','Az új jelszó legalább 8 karakter legyen.');return;}
  if(password!==confirm){Alert.alert('Nem egyeznek','A két jelszó nem ugyanaz.');return;}
  setLoading(true);
  try{
   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;
   await supabase.auth.signOut();
   Alert.alert('Sikeres jelszócsere','A jelszavad megváltozott. Most már bejelentkezhetsz az új jelszavaddal.',[{text:'Bejelentkezés',onPress:()=>router.replace('/login')}]);
  }catch(error){
   Alert.alert('Nem sikerült a jelszócsere',error instanceof Error?error.message:'Próbáld újra.');
  }finally{setLoading(false);}
 }

 const title=step==='email'?'Jelszó visszaállítása':step==='code'?'E-mail-kód ellenőrzése':'Új jelszó megadása';
 const subtitle=step==='email'?'Add meg a VORQYNE-fiókodhoz tartozó e-mail-címet. Küldünk egy egyszer használatos kódot.':step==='code'?'Írd be az e-mailben kapott 6 számjegyű kódot. A kód egyszer használható és rövid ideig érvényes.':'Adj meg egy új, legalább 8 karakteres jelszót.';

 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>step==='email'?router.back():setStep(step==='password'?'code':'email')} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}>
   <Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text>
  </TouchableOpacity>
  <View style={{alignItems:'center',marginTop:22,marginBottom:20}}><BrandMark size={70}/></View>
  <H title={title} sub={subtitle}/>
  <GlassCard>
   {step==='email'?<>
    <TextInput value={email} onChangeText={setEmail} placeholder="E-mail cím" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={field}/>
    {loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="VISSZAÁLLÍTÓ KÓD KÜLDÉSE" onPress={sendCode} icon="mail"/>}
   </>:step==='code'?<>
    <TextInput value={code} onChangeText={v=>setCode(v.replace(/\\D/g,'').slice(0,6))} placeholder="6 számjegyű kód" placeholderTextColor={C.muted} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} style={[field,{textAlign:'center',letterSpacing:8,fontSize:22,fontWeight:'800'}]}/>
    {loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="KÓD ELLENŐRZÉSE" onPress={verifyCode} icon="shield-checkmark"/>}
    <TouchableOpacity onPress={sendCode} disabled={loading} style={{padding:14,alignItems:'center'}}><Text style={{color:C.cyan,fontWeight:'800'}}>ÚJ KÓD KÉRÉSE</Text></TouchableOpacity>
   </>:<>
    <TextInput value={password} onChangeText={setPassword} placeholder="Új jelszó" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/>
    <TextInput value={confirm} onChangeText={setConfirm} placeholder="Új jelszó megerősítése" placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={field}/>
    {loading?<ActivityIndicator color={C.purple}/>:<GlowButton title="ÚJ JELSZÓ MENTÉSE" onPress={savePassword} icon="check"/>}
   </>}
  </GlassCard>
 </Screen></SafeAreaView>;
}