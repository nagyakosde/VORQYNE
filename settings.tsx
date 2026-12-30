import React,{useCallback,useEffect,useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Switch,Alert,ActivityIndicator,DeviceEventEmitter} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard,H} from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';
import {KeyboardSafeView} from '@/components/KeyboardSafeView';
import {supabase} from './supabase';
import {defaultWellbeing,loadUsageMinutes,loadWellbeing,saveWellbeing,type WellbeingSettings} from '@/lib/wellbeing';
import {loadAgeBand,declareBirthdate,isMinor,type AgeBand} from '@/lib/ageAssurance';
import {loadVorqiSettings,saveVorqiSetting,VORQI_ENABLED_KEY,VORQI_FLOATING_KEY,VORQI_SETTINGS_EVENT,vorqi} from '@/lib/vorqi';
import {VorqiAvatarView} from '@/components/VorqiAvatar';
import {PullRefreshScrollView,usePullRefresh} from '@/components/PullRefresh';
import {useT, useTr} from '@/lib/i18n/translations';
import BirthdatePicker from '@/components/BirthdatePicker';
import {useAppTheme} from '@/lib/appTheme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import type {ThemeMode} from '@/lib/theme';

const REDUCE_MOTION_KEY='@vorqyne/reduce-motion';
const AUTO_LOGIN_KEY='@vorqyne/auto-login';

export default function Settings(){
 const t=useT(); const tr=useTr();
 const {mode:themeMode,setMode:setThemeMode}=useAppTheme();
 const [reduceMotion,setReduceMotion]=useState(false);
 const [autoLogin,setAutoLogin]=useState(false);
 const [loadingPreference,setLoadingPreference]=useState(true);
 const [savingPreference,setSavingPreference]=useState(false);
 const [isOwner,setIsOwner]=useState(false);
 const [wellbeing,setWellbeing]=useState<WellbeingSettings>(defaultWellbeing);
 const [usageToday,setUsageToday]=useState(0);
 const [ageBand,setAgeBand]=useState<AgeBand>('unknown');
 const [birthdate,setBirthdate]=useState('');
 const [vorqiEnabled,setVorqiEnabled]=useState(true);
 const [vorqiFloating,setVorqiFloating]=useState(true);
 const [vorqiStrong,setVorqiStrong]=useState(false);const [vorqiStrongDownloaded,setVorqiStrongDownloaded]=useState(false);
 useEffect(()=>{loadVorqiSettings().then(s=>{setVorqiEnabled(s.enabled);setVorqiFloating(s.floating);}).catch(()=>{});const sub=DeviceEventEmitter.addListener(VORQI_SETTINGS_EVENT,()=>{loadVorqiSettings().then(s=>{setVorqiEnabled(s.enabled);setVorqiFloating(s.floating);}).catch(()=>{});});vorqi.getState().then(s=>{if(s){setVorqiStrong(!!s.strongModelEnabled);setVorqiStrongDownloaded(!!s.strongModelReady);}}).catch(()=>{});return()=>sub.remove();},[]);
 async function toggleVorqiStrong(value:boolean){if(vorqiStrongDownloaded&&vorqiStrong)return;setVorqiStrong(value);const s=await vorqi.setStrongModel(value);if(s)setVorqiStrong(!!s.strongModelEnabled);else{setVorqiStrong(!value);Alert.alert('Erősebb VORQI',tr("Ehhez frissítsd az appot a legújabb verzióra."));}}
 async function toggleVorqiEnabled(value:boolean){setVorqiEnabled(value);try{await saveVorqiSetting(VORQI_ENABLED_KEY,value);}catch{setVorqiEnabled(!value);Alert.alert('Mentési hiba',tr("A beállítást nem sikerült elmenteni."));}}
 async function toggleVorqiFloating(value:boolean){setVorqiFloating(value);try{await saveVorqiSetting(VORQI_FLOATING_KEY,value);}catch{setVorqiFloating(!value);Alert.alert('Mentési hiba',tr("A beállítást nem sikerült elmenteni."));}}
 useEffect(()=>{loadAgeBand().then(setAgeBand).catch(()=>{});},[]);
 async function declareAge(){try{const r=await declareBirthdate(birthdate);setAgeBand(r.band);setBirthdate('');Alert.alert('Korcsoport mentve',r.serverStored?'A korcsoportod szerveroldalon rögzítve. A születési dátumodat nem tároljuk.':tr("A korcsoport ezen az eszközön mentve; szerveroldali rögzítés a következő adatbázis-frissítés után élesedik."));}catch(e){Alert.alert('Korcsoport',e instanceof Error?e.message:'Hiba történt.');}}
 useEffect(()=>{let alive=true;loadWellbeing().then(s=>{if(alive)setWellbeing(s);}).catch(()=>{});loadUsageMinutes().then(m=>{if(alive)setUsageToday(m);}).catch(()=>{});return()=>{alive=false;};},[]);
 async function updateWellbeing(patch:Partial<WellbeingSettings>){const next={...wellbeing,...patch};setWellbeing(next);try{await saveWellbeing(next);}catch{Alert.alert('Mentési hiba',tr("A beállítást nem sikerült elmenteni."));}}
 const Chips=({options,value,onPick}:{options:{label:string,value:number}[],value:number,onPick:(v:number)=>void})=><View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:8}}>{options.map(o=><TouchableOpacity key={o.value} onPress={()=>onPick(o.value)} style={{borderRadius:999,paddingHorizontal:12,paddingVertical:7,backgroundColor:value===o.value?'#23272F':'#1A2D3D'}}><Text style={{color:'white',fontWeight:'800',fontSize:11}}>{o.label}</Text></TouchableOpacity>)}</View>;
 const Toggle=({label,description,value,onChange,disabled}:{label:string,description:string,value:boolean,onChange:(v:boolean)=>void,disabled?:boolean})=><View style={{flexDirection:'row',alignItems:'center',paddingVertical:11,opacity:disabled?0.45:1}}><View style={{flex:1}}><Text style={{color:disabled?'#9A9AA5':C.white,fontWeight:'800',fontSize:13}}>{label}</Text><Text style={{color:C.muted,fontSize:10,marginTop:3,lineHeight:15}}>{description}</Text></View><Switch value={value} onValueChange={onChange} disabled={!!disabled} trackColor={{false:'#344A5E',true:disabled?'#6E6E7A':'#C9A24B'}} thumbColor={disabled?'#C9C9D1':'#FFFFFF'}/></View>;
 useEffect(()=>{supabase.auth.getUser().then(async({data})=>{if(!data.user)return;const {data:profile}=await supabase.from('profiles').select('role').eq('id',data.user.id).maybeSingle();setIsOwner(profile?.role==='owner');});},[]);
 useEffect(()=>{
  let alive=true;
  Promise.all([AsyncStorage.getItem(REDUCE_MOTION_KEY),AsyncStorage.getItem(AUTO_LOGIN_KEY)]).then(([v,a])=>{if(alive){setReduceMotion(v==='true');setAutoLogin(a==='true');}})
   .catch(()=>Alert.alert('Beállítások',tr("A helyi beállítás nem tölthető be.")))
   .finally(()=>{if(alive)setLoadingPreference(false);});
  return()=>{alive=false;};
 },[]);
 async function toggleReduceMotion(value:boolean){
  const previous=reduceMotion;
  setReduceMotion(value);setSavingPreference(true);
  try{await AsyncStorage.setItem(REDUCE_MOTION_KEY,String(value));}
  catch{setReduceMotion(previous);Alert.alert('Mentési hiba',tr("A beállítást nem sikerült elmenteni."));}
  finally{setSavingPreference(false);}
 }
 async function toggleAutoLogin(value:boolean){setAutoLogin(value);await AsyncStorage.setItem(AUTO_LOGIN_KEY,String(value));if(!value)await AsyncStorage.removeItem('@vorqyne/remember-email');}
 async function signOut(){
  Alert.alert('Kijelentkezés',tr("Biztosan kijelentkezel a VORQYNE-fiókodból?"),[
   {text:'Mégse',style:'cancel'},
   {text:'Kijelentkezés',style:'destructive',onPress:async()=>{
    const {error}=await supabase.auth.signOut();
    if(error)Alert.alert('Hiba',error.message);else router.replace('/');
   }}
  ]);
 }
 const reloadSettings=useCallback(async()=>{
  const [vorqi,band,well,usage,reduce,auto]=await Promise.all([
   loadVorqiSettings().catch(()=>null),loadAgeBand().catch(()=>null),
   loadWellbeing().catch(()=>null),loadUsageMinutes().catch(()=>null),
   AsyncStorage.getItem(REDUCE_MOTION_KEY).catch(()=>null),
   AsyncStorage.getItem(AUTO_LOGIN_KEY).catch(()=>null)]);
  if(vorqi){setVorqiEnabled(vorqi.enabled);setVorqiFloating(vorqi.floating);}
  if(band)setAgeBand(band);
  if(well)setWellbeing(well);
  if(usage!==null&&usage!==undefined)setUsageToday(usage);
  setReduceMotion(reduce==='true');setAutoLogin(auto==='true');
 },[]);
 const {refreshing,onRefresh}=usePullRefresh(reloadSettings);
 const Link=({icon,label,route,description}:{icon:any,label:string,route:string,description?:string})=>
  <TouchableOpacity onPress={()=>router.push(route as any)} activeOpacity={.78}
   style={{flexDirection:'row',alignItems:'center',paddingVertical:15,borderBottomWidth:1,borderBottomColor:C.line}}>
   <View style={{width:39,height:39,borderRadius:13,backgroundColor:'#C9A24B22',alignItems:'center',justifyContent:'center'}}>
    <Ionicons name={icon} size={20} color={C.purple}/>
   </View>
   <View style={{marginLeft:12,flex:1}}>
    <Text style={{color:C.white,fontWeight:'800',fontSize:13}}>{label}</Text>
    {description?<Text style={{color:C.muted,fontSize:10,marginTop:3}}>{description}</Text>:null}
   </View>
   <Ionicons name="chevron-forward" size={18} color={C.muted}/>
  </TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><AuroraBackdrop />
  <KeyboardSafeView><PullRefreshScrollView refreshing={refreshing} onRefresh={onRefresh} style={{flex:1}} contentContainerStyle={{flexGrow:1,padding:18,paddingBottom:122}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
   <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/profile')} style={{height:38,justifyContent:'center'}}>
    <Ionicons name="chevron-back" size={25} color={C.white}/>
   </TouchableOpacity>
   <View style={{marginTop:8,marginBottom:19}}>
    <Text style={{color:'#A8C7E3',fontSize:10,fontWeight:'900',letterSpacing:3.2}}>V O R Q Y N E  /  P R E F E R E N C E S</Text>
    <Text style={{color:C.white,fontSize:31,fontWeight:'900',letterSpacing:-.8,marginTop:8}}>{t('settings')}</Text>
    <Text style={{color:C.muted,fontSize:13,lineHeight:20,marginTop:6}}>{tr("A fiókod és az alkalmazásélmény személyre szabása.")}</Text>
   </View>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>{tr("FIÓK ÉS BIZTONSÁG")}</Text>
    <Link icon="person-circle-outline" label={t('profileEdit')} description="Név, felhasználónév és profilkép" route="/profile-edit"/>
    <Link icon="shield-checkmark-outline" label={t('privacy')} description="Láthatóság és fiókbiztonság" route="/privacy"/>
    <Link icon="notifications-outline" label={t('notifications')} description="Értesítési központ és olvasatlan események" route="/notifications"/>
    <Link icon="language-outline" label={t('language')} description="Az alkalmazás nyelvének kiválasztása" route="/language"/>
   </GlassCard>

   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.pink,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>{tr("TÉMA BEÁLLÍTÁS")}</Text>
    <Text style={{color:C.white,fontSize:20,fontWeight:'900',letterSpacing:-.4}}>{tr("Válaszd ki a megjelenést")}</Text>
    <Text style={{color:C.muted,fontSize:11,marginTop:4,marginBottom:12}}>{tr("Mindenki számára elérhető, a választásod megmarad ezen az eszközön.")}</Text>
    <Text style={{color:C.cyan,fontSize:11,fontWeight:'900',marginBottom:12}}>Gemini dizájn aktív · mindhárom mód Gemini neon-arany rendszerrel</Text>
    {([
      {mode:'light' as ThemeMode,label:'Világos mód',desc:'Gemini neon · fehér háttér · fekete szöveg',swatch:'#FFFFFF',swatchText:'#7B2CBF'},
      {mode:'dark' as ThemeMode,label:'Sötét mód',desc:'Gemini neon · sötét kozmikus háttér',swatch:'#070914',swatchText:'#00E5FF'},
      {mode:'vorqyne' as ThemeMode,label:'VORQYNE mód',desc:'Alapértelmezett Gemini neon világ',swatch:'#0D1126',swatchText:'#F5C563'},
    ]).map(o=>{
      const selected=themeMode===o.mode;
      return <TouchableOpacity key={o.mode} accessibilityRole="radio" accessibilityState={{selected}} accessibilityLabel={o.label}
        onPress={()=>{setThemeMode(o.mode).catch(()=>Alert.alert('Mentési hiba',tr("A téma beállítást nem sikerült elmenteni.")));}}
        activeOpacity={.82}
        style={{flexDirection:'row',alignItems:'center',padding:14,borderRadius:22,marginBottom:10,backgroundColor:selected?'rgba(202,151,33,0.14)':C.panel2,shadowColor:'#000000',shadowOpacity:selected?.22:.08,shadowRadius:14,shadowOffset:{width:0,height:5},elevation:selected?5:2}}>
        <View style={{width:42,height:42,borderRadius:21,backgroundColor:o.swatch,alignItems:'center',justifyContent:'center',shadowColor:'#000',shadowOpacity:.18,shadowRadius:8,elevation:3}}>
          <Text style={{color:o.swatchText,fontWeight:'900',fontSize:15}}>{o.mode==='vorqyne'?'V':o.mode==='light'?'☀':'☾'}</Text>
        </View>
        <View style={{marginLeft:13,flex:1}}>
          <Text style={{color:C.white,fontWeight:'900',fontSize:15}}>{o.label}</Text>
          <Text style={{color:C.muted,fontSize:11,marginTop:3}}>{o.desc}</Text>
        </View>
        <View style={{width:28,height:28,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:selected?'#CA9721':C.line}}>
          {selected&&<Ionicons name="checkmark" size={17} color="#FFFFFF"/>}
        </View>
      </TouchableOpacity>;
    })}
    <Text style={{color:C.muted,fontSize:10,lineHeight:15}}>{tr("Világos módban a fehér szöveg automatikusan feketére vált, sötét módban fordítva. Videókon a szöveg olvasható marad.")}</Text>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>{tr("MEGJELENÉS ÉS HASZNÁLAT")}</Text>

    <View style={{flexDirection:'row',alignItems:'center',paddingVertical:14}}>
     <View style={{width:39,height:39,borderRadius:13,backgroundColor:'#C9A24B22',alignItems:'center',justifyContent:'center'}}>
      <Ionicons name="sparkles-outline" size={20} color={C.purple}/>
     </View>
     <View style={{marginLeft:12,flex:1}}>
      <Text style={{color:C.white,fontWeight:'800',fontSize:13}}>{tr("Csökkentett animáció")}</Text>
      <Text style={{color:C.muted,fontSize:10,marginTop:3}}>{tr("Mentett beállítás ezen az eszközön")}</Text>
     </View>
     {loadingPreference||savingPreference?<ActivityIndicator color={C.purple}/>:<Switch value={reduceMotion} onValueChange={toggleReduceMotion} trackColor={{false:'#344A5E',true:'#C9A24B'}} thumbColor="#FFFFFF"/>}
    </View>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:'#CA9721',fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>{tr("VORQI AI SEGÉD")}</Text>
    <View style={{flexDirection:'row',alignItems:'center',paddingVertical:8}}>
     <View style={{width:52,height:52,borderRadius:26,backgroundColor:'#346FA355',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
      <VorqiAvatarView state="listening" style={{width:50,height:50}}/>
     </View>
     <View style={{marginLeft:12,flex:1}}>
      <Text style={{color:C.white,fontWeight:'900',fontSize:16}}>VORQI</Text>
      <Text style={{color:C.muted,fontSize:11,marginTop:3}}>{tr("A VORQYNE AI segédje")}</Text>
     </View>
    </View>
    <Toggle label="VORQI bekapcsolva" description="Kérdezhetsz tőle az appban" value={vorqiEnabled} onChange={toggleVorqiEnabled}/>
    <Toggle label="Lebegő VORQI" description="Kis lebegő AI ikon belépés után; kezdőképernyőn sosem jelenik meg" value={vorqiFloating} onChange={toggleVorqiFloating}/>
    <Toggle label="Erősebb VORQI" description={vorqiStrongDownloaded?"Erősebb modell már letöltve ezen a készüléken":tr("Jobb válaszok, kb. 2,2 GB letöltés Wi-Fi-n; a megszokott modell tartalék marad")} value={vorqiStrong} onChange={toggleVorqiStrong} disabled={vorqiStrongDownloaded&&vorqiStrong}/>
    <TouchableOpacity onPress={()=>router.push('/vorqi' as any)} activeOpacity={.78} style={{flexDirection:'row',alignItems:'center',paddingVertical:13,borderTopWidth:1,borderTopColor:C.line}}>
     <View style={{flex:1}}>
      <Text style={{color:C.white,fontWeight:'800',fontSize:13}}>{tr("Információforrás")}</Text>
      <Text style={{color:C.muted,fontSize:10,marginTop:3}}>{tr("Wikipédia + offline tudás")}</Text>
     </View>
     <Ionicons name="chevron-forward" size={18} color={C.muted}/>
    </TouchableOpacity>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>{tr("JÓLLÉT ÉS VÉDELEM")}</Text>
    <Text style={{color:C.muted,fontSize:11,lineHeight:16}}>Mai használat ezen az eszközön: {usageToday} perc. Az emlékeztetők udvariasak és bármikor bezárhatók, nem zárnak ki az alkalmazásból.</Text>
    <Text style={{color:C.white,fontWeight:'800',fontSize:13,marginTop:14}}>{tr("Napi képernyőidő-cél")}</Text>
    <Chips options={[{label:'Ki',value:0},{label:'30 perc',value:30},{label:'60 perc',value:60},{label:'90 perc',value:90},{label:'120 perc',value:120}]} value={wellbeing.screenTimeLimitMin} onPick={v=>updateWellbeing({screenTimeLimitMin:v})}/>
    <Text style={{color:C.white,fontWeight:'800',fontSize:13,marginTop:14}}>{tr("Szünetemlékeztető folyamatos használatnál")}</Text>
    <Chips options={[{label:'Ki',value:0},{label:'30 perc',value:30},{label:'60 perc',value:60},{label:'90 perc',value:90}]} value={wellbeing.reminderIntervalMin} onPick={v=>updateWellbeing({reminderIntervalMin:v})}/>
    <Toggle label="Éjszakai pihenőidő" description="22:00 és 07:00 között pihenésre emlékeztetünk." value={wellbeing.nightRestEnabled} onChange={v=>updateWellbeing({nightRestEnabled:v})}/>
    <Toggle label="Automatikus videólejátszás" description="Kikapcsolva a videók nem indulnak el maguktól a feedben." value={wellbeing.autoplay} onChange={v=>updateWellbeing({autoplay:v})}/>
    <Toggle label="Személyre szabott ajánlások" description="A Neked feed jelenleg a kedvelt alkotóid videóit emeli előre, időrendben. Kikapcsolva csak időrendi sorrendet kapsz." value={wellbeing.personalizedRecommendations} onChange={v=>updateWellbeing({personalizedRecommendations:v})}/>
    <Text style={{color:C.white,fontWeight:'800',fontSize:13,marginTop:8}}>{tr("Havi költési limit (COIN-vásárlás)")}</Text>
    <Chips options={[{label:'Nincs limit',value:0},{label:'10 €',value:10},{label:'25 €',value:25},{label:'50 €',value:50},{label:'100 €',value:100}]} value={wellbeing.monthlySpendingLimitEur} onPick={v=>updateWellbeing({monthlySpendingLimitEur:v})}/>
    <Text style={{color:C.white,fontWeight:'800',fontSize:13,marginTop:16}}>{tr("Korcsoport és korhatárok")}</Text>
    <Text style={{color:C.muted,fontSize:11,lineHeight:16,marginTop:4}}>Általános használat 16 éves kortól. LIVE indítás, LIVE-ajándék és COIN-vásárlás csak 18 éves kortól. Jelenlegi korcsoportod: {ageBand==='18_plus'?'18+':ageBand==='16_17'?'16–17':tr("még nincs megadva")}. Csak a korcsoportot tároljuk, a születési dátumot nem.{isMinor(ageBand)?' 16–17 évesen a profilod alapból privát, privát üzenet csak kölcsönös követéssel küldhető, célzott reklámot és személyre szabott ajánlást nem kapsz.':''}</Text>
    <View style={{marginTop:10}}><BirthdatePicker value={birthdate} onChange={setBirthdate}/><TouchableOpacity onPress={declareAge} style={{height:46,borderRadius:14,backgroundColor:'#23272F',marginTop:10,alignItems:'center',justifyContent:'center'}}><Text style={{color:'white',fontWeight:'900',fontSize:12}}>{tr("MENTÉS")}</Text></TouchableOpacity></View>
    <Text style={{color:C.muted,fontSize:10,lineHeight:15,marginTop:10}}>{tr("A beállítások jelenleg ezen az eszközön tárolódnak. Fiókhoz kötött, szerveroldali érvényesítés előkészítve, jóváhagyás után kapcsolható be.")}</Text>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}>
    <Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginBottom:5}}>{tr("TÁMOGATÁS")}</Text>
    <Link icon="help-circle-outline" label="Súgó és támogatás" description="Segítség és hibabejelentés" route="/report"/>
    <Link icon="information-circle-outline" label="A VORQYNE-ról" description="Verzió és alkalmazásinformáció" route="/about"/>
    <Link icon="chatbubble-ellipses-outline" label="Kapcsolat" description="Kérdés küldése a VORQYNE csapatának" route="/report"/>
    {isOwner&&<Link icon="flag-outline" label="Panaszok · OWNER" description="Bejelentések részletei és hivatkozások" route="/complaints"/>}
    <Link icon="shield-checkmark-outline" label="Biztonsági központ" description="Fiókvédelem és jelentések" route="/privacy"/>
   </GlassCard>
   <GlassCard style={{padding:16,marginBottom:13}}><Text style={{color:C.cyan,fontSize:10,fontWeight:'900',letterSpacing:1.5}}>{tr("BIZTONSÁGI BEÁLLÍTÁSOK")}</Text><View style={{flexDirection:'row',alignItems:'center',paddingTop:14}}><View style={{flex:1}}><Text style={{color:C.white,fontWeight:'800'}}>{tr("Automatikus belépés")}</Text><Text style={{color:C.muted,fontSize:10,marginTop:3}}>{tr("Kikapcsolva az app nem lép be automatikusan.")}</Text></View><Switch value={autoLogin} onValueChange={toggleAutoLogin}/></View></GlassCard>
   <TouchableOpacity onPress={signOut} activeOpacity={.82} style={{borderRadius:17,borderWidth:1,borderColor:'#9F7E31',padding:16,alignItems:'center',backgroundColor:'#312814',flexDirection:'row',justifyContent:'center',gap:9}}>
    <Ionicons name="log-out-outline" size={18} color="#EFD69B"/>
    <Text style={{color:'#EFD69B',fontWeight:'900',letterSpacing:.5}}>{tr("KIJELENTKEZÉS")}</Text>
   </TouchableOpacity>
  </PullRefreshScrollView></KeyboardSafeView>
  <PrimaryNav />
 </SafeAreaView>;
}
