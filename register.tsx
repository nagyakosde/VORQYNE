import React, { useState } from 'react';
import { useT, useTr} from '@/lib/i18n/translations';
import { View, Text, SafeAreaView, Alert, TextInput, ActivityIndicator, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { BrandMark, Wordmark } from '@/components/Brand';
import { Screen, H, GlowButton, GlassCard } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { ageBandFromBirthdate, canUseGeneral, declareBirthdate } from '@/lib/ageAssurance';
import { kaiAgeCheck, kaiConfigured, kaiStatusLabel } from '@/lib/kaiAgeCheck';
import KaiAgeGateStep from '@/components/KaiAgeGate';
import { validateRealName } from '@/lib/realName';
import { saveSocialRegistrationPending } from '@/lib/socialRegistration';
import BirthdatePicker from '@/components/BirthdatePicker';
import { reservedProfileNameError } from '@/lib/profileName';

const inputStyle = { height: 52, borderRadius: 17, borderWidth: 1, borderColor: '#456B8C', backgroundColor:C.input, paddingHorizontal: 15, color: C.white, marginBottom: 11, fontSize: 14 } as const;

export default function Register() {
 const t=useT(); const tr=useTr();
  const [username,setUsername]=useState('');
  const [nickname,setNickname]=useState('');
  const [realName,setRealName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [confirmPassword,setConfirmPassword]=useState('');
  const [usernameState,setUsernameState]=useState<'idle'|'checking'|'available'|'taken'>('idle');
  const [loading,setLoading]=useState(false);
  const [socialLoading,setSocialLoading]=useState(false);
  const [acceptedTerms,setAcceptedTerms]=useState(false);
  const [birthdate,setBirthdate]=useState('');
  const [showKaiGate,setShowKaiGate]=useState(false);
  const [kaiPassed,setKaiPassed]=useState(false);

  async function socialSignIn(provider:'google'|'apple'|'facebook',skipKaiGate=false) {
    if(socialLoading)return;
    const cleanRealName=validateRealName(realName);
    if(!cleanRealName){Alert.alert('Valódi név szükséges',tr("Közösségi regisztráció előtt add meg a valódi nevedet. Nem jelenik meg másoknak az appban."));return;}
    const band=ageBandFromBirthdate(birthdate);
    if(!band||!canUseGeneral(band)){Alert.alert('Korhatár',tr("Közösségi regisztráció előtt add meg születési dátumodat. A VORQYNE általános használata 16 éves kortól érhető el."));return;}
    if(!acceptedTerms){Alert.alert('Elfogadás szükséges',tr("A közösségi regisztrációhoz fogadd el a Felhasználási feltételeket és az Adatvédelmi irányelveket."));return;}
    if(kaiConfigured&&!kaiPassed&&!skipKaiGate){setShowKaiGate(true);Alert.alert('Életkor-ellenőrzés',tr("Előbb fejezd be a Kai életkor-ellenőrzést, utána folytatható a közösségi regisztráció."));return;}
    setSocialLoading(true);
    await saveSocialRegistrationPending(cleanRealName,birthdate);
    try {
      const redirectTo=Linking.createURL('auth/callback');
      const {data,error}=await supabase.auth.signInWithOAuth({provider,options:{redirectTo,skipBrowserRedirect:true}});
      if(error)throw error;
      if(!data.url)throw new Error('A bejelentkezési hivatkozás nem érkezett meg.');
      await Linking.openURL(data.url);
    }catch(error){
      Alert.alert('Közösségi regisztráció',error instanceof Error?error.message:'A szolgáltató most nem érhető el. Ellenőrizd a Supabase OAuth-beállításait.');
    }finally{setSocialLoading(false);}
  }

  async function checkUsername(value=username) {
    const clean=value.trim().replace(/^@/,'');
    if(clean.length<3||clean.length>24||!/^[a-zA-Z0-9_]+$/.test(clean)||reservedProfileNameError(clean,null,null)){setUsernameState(reservedProfileNameError(clean,null,null)?'taken':'idle');return false;}
    setUsernameState('checking');
    const {data,error}=await supabase.rpc('vorqyne_username_available',{p_username:clean,p_user_id:null});
    if(error){setUsernameState('idle');return false;}
    const available=data===true;
    setUsernameState(available?'available':'taken');
    return available;
  }

  async function signUp(skipKaiGate=false) {
    const cleanUsername=username.trim().replace(/^@/,'');
    const cleanNickname=nickname.trim();
    const cleanRealName=validateRealName(realName);
    if(cleanUsername.length<3||cleanUsername.length>24||!/^[a-zA-Z0-9_]+$/.test(cleanUsername)){
      Alert.alert('Hibás felhasználónév',tr("3–24 karaktert használj: angol betűk, számok és aláhúzás."));return;
    }
    if(cleanNickname.length<2||cleanNickname.length>30){Alert.alert('Hibás becenév',tr("A becenév 2–30 karakter hosszú lehet."));return;}const reservedError=reservedProfileNameError(cleanUsername,cleanNickname,null);if(reservedError){Alert.alert('Védett név',reservedError);return;}
    if(!cleanRealName){Alert.alert('Valódi név szükséges',tr("Add meg a valódi nevedet (vezetéknév és keresztnév). Nem jelenik meg másoknak az appban."));return;}
    if(!await checkUsername(cleanUsername)){Alert.alert('Foglalt felhasználónév',tr("Ez a felhasználónév már foglalt, vagy most nem ellenőrizhető. Válassz másikat."));return;}
    if(!email.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){Alert.alert('Hibás e-mail cím',tr("Ellenőrizd az e-mail címedet."));return;}
    if(password.length<8){Alert.alert('Túl rövid jelszó',tr("A jelszó legalább 8 karakter legyen."));return;}
    if(password!==confirmPassword){Alert.alert('Nem egyeznek a jelszavak',tr("A két jelszó nem ugyanaz."));return;}
    const band=ageBandFromBirthdate(birthdate);
    if(!band){Alert.alert('Születési dátum',tr("Válaszd ki a születési dátumodat az év, hónap és nap görgetésével. Csak a korcsoportodat tároljuk, a dátumot nem."));return;}
    if(!canUseGeneral(band)){Alert.alert('Korhatár',tr("A VORQYNE általános használata 16 éves kortól érhető el. LIVE indítás, LIVE-ajándék és COIN-vásárlás 18 éves kortól."));return;}
    const ageCheck=kaiAgeCheck(birthdate);
    if(!ageCheck){Alert.alert('Korhatár',tr("A VORQYNE általános használata 16 éves kortól érhető el."));return;}
    if(!acceptedTerms){Alert.alert('Elfogadás szükséges',tr("A regisztrációhoz fogadd el a Felhasználási feltételeket és az Adatvédelmi irányelveket."));return;}
    if(kaiConfigured&&!kaiPassed&&!skipKaiGate){setShowKaiGate(true);return;}
    setLoading(true);
    try{
      const {data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{username:cleanUsername,display_name:cleanNickname,real_name_private:cleanRealName,age_band:band,age_check_provider:ageCheck.provider,age_check_status:ageCheck.status}}});
      if(error)throw error;
      if(data.session){await declareBirthdate(birthdate).catch(()=>{});if(data.user){await supabase.from('profile_private').upsert({user_id:data.user.id,real_name:cleanRealName}).then(()=>{},()=>{});}Alert.alert('Sikeres regisztráció',tr("A VORQYNE-fiókod elkészült."));router.replace('/home');}
      else{Alert.alert('Ellenőrizd az e-mailjeidet',tr("Küldtünk egy megerősítő levelet. A fiókod aktiválásához nyisd meg a benne lévő hivatkozást."));router.back();}
    }catch(error){Alert.alert('Nem sikerült a regisztráció',error instanceof Error?error.message:'Ismeretlen hiba történt.');}
    finally{setLoading(false);}
  }
  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
    <TouchableOpacity onPress={()=>router.back()} style={{height:44,justifyContent:'center',flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:7}}><Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'700'}}>{t('back')}</Text></TouchableOpacity>
    <View style={{alignItems:'center',marginTop:10,marginBottom:20}}><BrandMark size={64}/><View style={{marginTop:5}}><Wordmark small/></View></View>
    <H title={t('register')} sub="Hozd létre a saját VORQYNE-fiókodat!"/>
    <GlassCard>
      <Text style={{color:C.muted,fontSize:11,marginBottom:6}}>{tr("Felhasználónév · 3–24 karakter · maximum 24 karakter")}</Text>
      <TextInput value={username} onChangeText={v=>{setUsername(v.replace(/[^a-zA-Z0-9_@]/g,''));setUsernameState('idle');}} onBlur={()=>{void checkUsername();}} placeholder="" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} maxLength={25} style={inputStyle}/>
      {usernameState!=='idle'&&<Text style={{color:usernameState==='available'?'#34D399':usernameState==='taken'?'#FB7185':C.muted,fontSize:11,marginTop:-5,marginBottom:10}}>{usernameState==='checking'?tr("Ellenőrzés…"):usernameState==='available'?tr("✓ Ez a név szabad"):tr("Ez a név már foglalt")}</Text>}
      <Text style={{color:C.muted,fontSize:11,marginBottom:6}}>{tr("Becenév / megjelenő név · 2–30 karakter")}</Text>
      <TextInput value={nickname} onChangeText={setNickname} placeholder={tr("Ahogy mások látnak")} placeholderTextColor={C.muted} maxLength={30} style={inputStyle}/>
      <Text style={{color:C.muted,fontSize:11,marginBottom:6}}>{tr("Valódi név · csak ellenőrzésre")}</Text>
      <TextInput value={realName} onChangeText={setRealName} placeholder={tr("Vezetéknév Keresztnév")} placeholderTextColor={C.muted} autoCapitalize="words" autoCorrect={false} maxLength={80} style={inputStyle}/>
      <Text style={{color:C.muted,fontSize:10,lineHeight:15,marginTop:-5,marginBottom:11}}>{tr("Nem jelenik meg másoknak az appban.")}</Text>
      <TextInput value={email} onChangeText={setEmail} placeholder={tr("E-mail cím")} placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={inputStyle}/>
      <TextInput value={password} onChangeText={setPassword} placeholder={tr("Jelszó (min. 8 karakter)")} placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={inputStyle}/>
      <Text style={{color:C.muted,fontSize:11,marginBottom:6}}>{tr("Születési dátum · görgesd az év, hónap és nap oszlopokat · csak a korcsoportot tároljuk")}</Text>
      <View style={{marginBottom:11}}><BirthdatePicker value={birthdate} onChange={setBirthdate}/></View>
      <Text style={{color:C.muted,fontSize:10,lineHeight:15,marginBottom:11}}>{tr("Általános használat 16 éves kortól. LIVE indítás, LIVE-ajándék és COIN-vásárlás csak 18 éves kortól. 16–17 évesen a profil alapból privát, üzenet csak kölcsönös követéssel, célzott reklám nélkül.")}</Text>
      <Text style={{color:C.muted,fontSize:10,lineHeight:15,marginBottom:11}}>{kaiStatusLabel()}</Text>
      <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder={tr("Jelszó megerősítése")} placeholderTextColor={C.muted} secureTextEntry autoCapitalize="none" style={inputStyle}/>
      <TouchableOpacity onPress={()=>setAcceptedTerms(value=>!value)} activeOpacity={0.85} style={{flexDirection:'row',alignItems:'center',gap:10,marginBottom:12,paddingVertical:7}}>
        <View style={{width:22,height:22,borderRadius:6,borderWidth:1.5,borderColor:acceptedTerms?'#C9A24B':'#76658D',backgroundColor:acceptedTerms?'#3E84C2':'#0B0D18',alignItems:'center',justifyContent:'center'}}>
          {acceptedTerms&&<Ionicons name="checkmark" size={16} color="white"/>}
        </View>
        <View style={{flex:1}}>
          <Text style={{color:C.muted,fontSize:11,lineHeight:17}}>{tr("Elfogadom a következő dokumentumokat:")}</Text>
          <TouchableOpacity onPress={()=>router.push('/terms')} accessibilityRole="link" style={{paddingVertical:5,alignSelf:'flex-start'}}>
            <Text style={{color:'#B3CFE7',fontSize:12,fontWeight:'700',textDecorationLine:'underline'}}>{tr("Felhasználási feltételek megtekintése")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={()=>router.push('/privacy')} accessibilityRole="link" style={{paddingVertical:5,alignSelf:'flex-start'}}>
            <Text style={{color:'#B3CFE7',fontSize:12,fontWeight:'700',textDecorationLine:'underline'}}>{tr("Adatvédelmi tájékoztató megtekintése")}</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
      {showKaiGate&&kaiConfigured&&<View style={{marginBottom:12}}><KaiAgeGateStep birthdate={birthdate} email={email} onPass={()=>{setKaiPassed(true);setShowKaiGate(false);void signUp(true);}}/></View>}
      {loading?<ActivityIndicator color={C.purple} style={{marginTop:16}}/>:<GlowButton title="REGISZTRÁCIÓ" onPress={()=>void signUp()}/>}
    </GlassCard>
    <Text style={{color:C.muted,textAlign:'center',marginTop:16,marginBottom:8}}>{tr("Vagy regisztrálj közösségi fiókkal")}</Text>
    <View style={{flexDirection:'row',gap:8}}>
      {([{provider:'google',label:'Google',icon:'logo-google'},{provider:'apple',label:'Apple',icon:'logo-apple'},{provider:'facebook',label:'Facebook',icon:'logo-facebook'}] as const).map(item=><TouchableOpacity key={item.provider} onPress={()=>void socialSignIn(item.provider)} disabled={socialLoading} style={{flex:1,minHeight:48,borderRadius:14,borderWidth:1,borderColor:'#456B8C',backgroundColor:'#0D151C',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:6,opacity:socialLoading?0.55:1}}>
        {socialLoading?<ActivityIndicator size="small" color={C.purple}/>:<Ionicons name={item.icon as any} size={17} color={C.white}/>}
        <Text style={{color:C.white,fontSize:10,fontWeight:'900'}}>{item.label}</Text>
      </TouchableOpacity>)}
    </View>
    <Text onPress={()=>router.back()} style={{color:C.cyan,textAlign:'center',padding:20}}>{tr("Már van fiókod? Bejelentkezés")}</Text>
  </Screen></SafeAreaView>;
}