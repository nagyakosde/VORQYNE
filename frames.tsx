import {useTr} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import React,{useEffect,useRef,useState} from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,Animated,Easing,Alert} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import {Image} from 'react-native';
import {Image as ExpoImage} from 'expo-image';
import {wheelDiscV2Artwork} from '@/components/WheelDiscV2Artwork';
import {wheelStandV2Artwork} from '@/components/WheelStandV2Artwork';
import {wheelPointerV2Artwork} from '@/components/WheelPointerV2Artwork';
import {frameArtworkFor} from '@/components/frame8';
import {supabase} from './supabase';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import {FRAME_SELECTED_KEY,setFrameForUser} from '@/lib/frameSync';
import OwnerNeonAuraFrame from '@/components/OwnerNeonAuraFrame';
import {productLogo} from '@/components/ProductLogo';
const FRAMES=[
 {id:'basic1',group:'Alap dizájnos',name:'Neon Kristály',price:50,color:'#38BDF8'},
 {id:'basic2',group:'Alap dizájnos',name:'Rózsaszín Fénykorona',price:80,color:'#F02BAF'},
 {id:'mid1',group:'Közepes',name:'Lila Csillagaura',price:200,color:'#A855F7'},
 {id:'mid2',group:'Közepes',name:'Kék Gyöngyhullám',price:300,color:'#237BFF'},
 {id:'adv1',group:'Haladó',name:'Kristály Korona',price:700,color:'#E879F9'},
 {id:'adv2',group:'Haladó',name:'Tűzgyűrű',price:1000,color:'#FB7185'},
 {id:'prem1',group:'Prémium',name:'Lángörvény',price:5000,color:'#F6C453'},
 {id:'prem2',group:'Prémium',name:'Jégkristály Korona',price:2500,color:'#22D3EE'},
];
// A tárcsa 16 szeletének közepe fokban, a fenti mutatótól az óramutató járásával mérve,
// az eredeti tárcsa-képről lemérve (szeletenként ~22,9 fok). Sorrend felülről:
// 1 COIN (0), 3 COIN (23), 5 COIN (46), Modern keret (68,5), Prémium keret (91,5),
// Mystery keret (114,5), 5 COIN (137), sima COIN (160), 3 COIN (183), sima COIN (206),
// 5 COIN (229), 1 COIN (251,5), Prémium keret (274,5), Mystery keret (297),
// "?" meglepetés (320), 1 COIN (343). Minden nyereménytípushoz a saját szelete tartozik.
const WHEEL_SEGMENT_CENTER={coin1:0,coin3:23,coin5:46,modern:68.5,premium:91.5,coin2:160,mystery:114.5,surprise:320};
function wheelTargetCenter(data:any):number{
 // A szerver minden nyereményhez megadja a cél-szegmenst; ez az elsődleges forrás.
 const seg=(WHEEL_SEGMENT_CENTER as any)?.[data?.segment];
 if(typeof seg==='number')return seg;
 if(data?.prize_type==='mystery_frame')return WHEEL_SEGMENT_CENTER.mystery;
 if(data?.prize_type==='surprise')return WHEEL_SEGMENT_CENTER.surprise;
 if(data?.prize_type==='frame')return data.frame_id==='prem1'?WHEEL_SEGMENT_CENTER.premium:WHEEL_SEGMENT_CENTER.modern;
 if(data?.prize_type==='duplicate_frame_coin')return WHEEL_SEGMENT_CENTER.coin5;
 if(data?.amount===2)return WHEEL_SEGMENT_CENTER.coin2;
 if(data?.amount===3)return WHEEL_SEGMENT_CENTER.coin3;
 if(data?.amount===5)return WHEEL_SEGMENT_CENTER.coin5;
 return WHEEL_SEGMENT_CENTER.coin1;
}
export default function Frames(){ const tr=useTr();
 useAppTheme();
 const [owned,setOwned]=useState<string[]>([]);const [selected,setSelected]=useState('');
 const [nextSpin,setNextSpin]=useState(0);const [prize,setPrize]=useState('');
 const [balance,setBalance]=useState<number|null>(null);const [unlimited,setUnlimited]=useState(false);
 const [busy,setBusy]=useState(false);const [now,setNow]=useState(Date.now());
 const spinAnim=useRef(new Animated.Value(0)).current;
 const spinAngleRef=useRef(0);
 async function load(){
  const {data:auth}=await supabase.auth.getUser();
  if(!auth.user){setOwned([]);setSelected('');setBalance(null);return;}
  const [{data:frames,error:framesError},{data:profile},{data:wallet},{data:wheel}] = await Promise.all([
   supabase.from('user_frames').select('frame_id').eq('user_id',auth.user.id),
   supabase.from('profiles').select('frame_id,role').eq('id',auth.user.id).maybeSingle(),
   supabase.from('vorqyne_coin_wallets').select('balance').eq('user_id',auth.user.id).maybeSingle(),
   supabase.from('wheel_state').select('last_spin_at').eq('user_id',auth.user.id).maybeSingle(),
  ]);
  if(framesError){setOwned([]);}
  else setOwned((frames??[]).map((x:any)=>x.frame_id));
  setSelected(profile?.frame_id||'');
  // Helyi tároló és minden felület szinkronja az adatbázis-értékkel.
  if(profile?.frame_id){await AsyncStorage.setItem(FRAME_SELECTED_KEY,profile.frame_id);setFrameForUser(auth.user.id,profile.frame_id);}
  setBalance(typeof wallet?.balance==='number'?wallet.balance:null);
  setUnlimited(profile?.role==='owner');
  setNextSpin(wheel?.last_spin_at?new Date(wheel.last_spin_at).getTime()+86400000:0);
 }
 useEffect(()=>{void load();const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
 async function choose(id:string){
  if(busy)return;setBusy(true);
  const {error}=await supabase.rpc('select_frame',{p_frame_id:id});
  setBusy(false);
  if(error){Alert.alert('Keret választása',error.message);return;}
  setSelected(id);await AsyncStorage.setItem(FRAME_SELECTED_KEY,id);
  const {data:auth}=await supabase.auth.getUser();
  if(auth.user)setFrameForUser(auth.user.id,id);
 }
 async function buy(f:any){
  // OWNER aktív slotjában az új neon aura keret van; a bolti keretek
  // a felhasználóknak érhetők el, OWNER avatarján nem cserélik le.
  if(unlimited){Alert.alert('OWNER keret aktív','Az OWNER neon aura keret az aktív kereted minden felületen. Ez a keret a felhasználóknak érhető el.');return;}
  if(owned.includes(f.id))return choose(f.id);
  Alert.alert('Keret vásárlása',unlimited?`${f.name} · OWNER ∞ VORQYNE COIN (teszt, nem fogy)`:`${f.name} · ${f.price} VORQYNE COIN`,[{text:'Mégsem',style:'cancel'},{text:'Megveszem',onPress:async()=>{
   setBusy(true);const {data,error}=await supabase.rpc('buy_frame',{p_frame_id:f.id});setBusy(false);
   if(error){Alert.alert('Nem sikerült megvenni',error.message.includes('Insufficient')?tr("Nincs elég VORQYNE COIN egyenleged."):error.message);return;}
   if(typeof data?.balance==='number')setBalance(data.balance);if(data?.unlimited)setUnlimited(true);
   setOwned(current=>[...new Set([...current,f.id])]);await load();void choose(f.id);
  }}]);
 }
 async function spin(){
  if(busy||nextSpin>now)return;
  setBusy(true);setPrize('');
  const {data,error}=await supabase.rpc('spin_wheel');
  if(error){setBusy(false);Alert.alert('Szerencsekerék',error.message);await load();return;}
  const spinFrom=spinAngleRef.current;
  const spinDelta=((360-wheelTargetCenter(data))-spinFrom%360+360)%360;
  const spinTo=spinFrom+1800+spinDelta;
  spinAnim.setValue(spinFrom);
  Animated.timing(spinAnim,{toValue:spinTo,duration:3500,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start(async()=>{
   spinAngleRef.current=spinTo%360;spinAnim.setValue(spinTo%360);
   const frameName=FRAMES.find(f=>f.id===data?.frame_id)?.name||'';
   const won=data?.prize_type==='frame'
     ? (data.frame_id==='prem1'?tr("Prémium keret · Lángörvény"):'Modern keret · Lila Csillagaura')
     : data?.prize_type==='mystery_frame'
       ? `Mystery keret · ${frameName}`
       : data?.prize_type==='surprise'
         ? (data.surprise_kind==='free_spin'?tr("Meglepetés: +1 ingyen pörgetés"):`${tr("Meglepetés")}: ${data.amount||0} VORQYNE COIN`)
         : data?.prize_type==='duplicate_frame_coin'
           ? `${data.amount} VORQYNE COIN (már megvolt a keret)`
           : `${data?.amount||0} VORQYNE COIN`;
   setPrize(won);
   if(typeof data?.balance==='number')setBalance(data.balance);
   if(data?.next_spin_at)setNextSpin(new Date(data.next_spin_at).getTime());
   await load();setBusy(false);
  });
 }
 const remain=Math.max(0,nextSpin-now);
 const countdown=remain>0?`${String(Math.floor(remain/3600000)).padStart(2,'0')}:${String(Math.floor(remain%3600000/60000)).padStart(2,'0')}:${String(Math.floor(remain%60000/1000)).padStart(2,'0')}`:'';
 const rotate=spinAnim.interpolate({inputRange:[0,3600],outputRange:['0deg','3600deg']});
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><PullRefreshScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color={C.white}/></TouchableOpacity>
 <Text style={{color:C.white,fontSize:28,fontWeight:'900',marginVertical:14}}>{tr("Profilkép keretek")}</Text>
 <Text style={{color:C.muted,marginBottom:14,lineHeight:19}}>A keretek és a szerencsekerék VORQYNE COIN-t használnak. Ez külön extra rendszer a LIVE-ajándékok COIN-jától: nincs pénzbeli értéke, készpénzre nem váltható.</Text>
 <GlassCard style={{padding:20,alignItems:'center',marginBottom:18}}>
  <Text style={{color:C.white,fontWeight:'900',fontSize:18}}>{tr("Szerencsekerék")}</Text>
  <Text style={{color:C.muted,marginTop:4}}>Ingyenes pörgetés 24 óránként · VORQYNE COIN egyenleg: {unlimited?'∞':balance??'—'} VORQYNE COIN</Text>
  <View style={{width:300,height:330.43,marginVertical:16}}>
   <Image source={wheelStandV2Artwork} style={{position:'absolute',left:0,top:0,width:300,height:330.43,zIndex:1}}/>
   <Animated.View style={{position:'absolute',left:8.04,top:2.61,width:282.61,height:282.61,zIndex:2,transform:[{rotate}]}}><Image source={wheelDiscV2Artwork} style={{width:282.61,height:282.61}}/></Animated.View>
   <Image source={wheelPointerV2Artwork} pointerEvents="none" style={{position:'absolute',left:133.7,top:8.7,width:31.52,height:29.35,zIndex:3}}/>
  </View>
  {!!prize&&<Text style={{color:'#F6C453',fontWeight:'900',marginBottom:10}}>Nyertél: {prize}</Text>}
  <TouchableOpacity disabled={busy||remain>0} onPress={spin} style={{backgroundColor:busy||remain>0?'#344A5E':'#23272F',borderRadius:16,paddingHorizontal:28,paddingVertical:14}}><Text style={{color:'white',fontWeight:'900'}}>{busy?'Pörög…':remain>0?`Következő pörgetés: ${countdown}`:tr("Pörgetés ingyen")}</Text></TouchableOpacity>
 </GlassCard>
 {unlimited&&<View>
  <Text style={{color:C.cyan,fontWeight:'900',marginVertical:12}}>OWNER</Text>
  <View style={{width:'47%',backgroundColor:C.panel,borderRadius:20,padding:16,alignItems:'center',borderWidth:2,borderColor:'#EC4899'}}>
   <View style={{width:96,height:96,alignItems:'center',justifyContent:'center',overflow:'visible'}}>
    <Image source={productLogo} style={{width:82,height:82}} resizeMode="contain"/>
    <OwnerNeonAuraFrame size={96}/>
   </View>
   <Text style={{color:C.white,fontWeight:'900',marginTop:14,textAlign:'center'}}>OWNER Neon Aura</Text>
   <Text style={{color:C.muted,marginTop:4}}>Kiválasztva · OWNER jogosultság</Text>
  </View>
 </View>}
 {[tr("Alap dizájnos"),tr("Közepes"),tr("Haladó"),tr("Prémium")].map(group=><View key={group}>
  <Text style={{color:C.cyan,fontWeight:'900',marginVertical:12}}>{group}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
  {FRAMES.filter(f=>f.group===group).map(f=><TouchableOpacity key={f.id} onPress={()=>buy(f)} style={{width:'47%',backgroundColor:C.panel,borderRadius:20,padding:16,alignItems:'center',borderWidth:!unlimited&&selected===f.id?2:1,borderColor:!unlimited&&selected===f.id?f.color:C.line}}>
   <ExpoImage source={frameArtworkFor(f.id) as any} autoplay contentFit="contain" style={{width:96,height:96}}/>
   <Text style={{color:C.white,fontWeight:'900',marginTop:10,textAlign:'center'}}>{f.name}</Text>
   <Text style={{color:C.muted,marginTop:4}}>{owned.includes(f.id)?(!unlimited&&selected===f.id?'Kiválasztva':tr("Leltárban · választás")):unlimited?f.price+' VORQYNE COIN · ∞ OWNER':f.price+' VORQYNE COIN'}</Text>
  </TouchableOpacity>)}
  </View></View>)}
 </PullRefreshScrollView></SafeAreaView>;
}
