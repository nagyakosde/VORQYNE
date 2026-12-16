import React,{useEffect,useRef,useState} from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,Animated,Easing,Alert} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import {Image} from 'react-native';
import {wheelArtwork,frameArtwork,frameBasic,frameMid,frameAdv} from '@/components/WheelArtwork';
import {supabase} from './supabase';
const FRAMES=[
 {id:'basic1',group:'Alap dizájnos',name:'Neon Kristály',price:50,color:'#38BDF8'},
 {id:'basic2',group:'Alap dizájnos',name:'Rózsaszín Fénykorona',price:80,color:'#F02BAF'},
 {id:'mid1',group:'Közepes',name:'Lila Csillagaura',price:200,color:'#A855F7'},
 {id:'mid2',group:'Közepes',name:'Kék Gyöngyhullám',price:300,color:'#237BFF'},
 {id:'adv1',group:'Haladó',name:'Kristály Korona',price:700,color:'#E879F9'},
 {id:'adv2',group:'Haladó',name:'Tűzgyűrű',price:1000,color:'#FB7185'},
 {id:'prem1',group:'Prémium',name:'Lángörvény',price:2500,color:'#F6C453'},
 {id:'prem2',group:'Prémium',name:'Jégkristály Korona',price:5000,color:'#22D3EE'},
];
export default function Frames(){
 const [owned,setOwned]=useState<string[]>([]);const [selected,setSelected]=useState('');
 const [lastSpin,setLastSpin]=useState(0);const [prize,setPrize]=useState('');
 const spinAnim=useRef(new Animated.Value(0)).current;
 useEffect(()=>{AsyncStorage.multiGet(['@vorqyne/frames-owned','@vorqyne/frame-selected','@vorqyne/wheel-last']).then(([a,b,c])=>{if(a[1])setOwned(JSON.parse(a[1]));if(b[1])setSelected(b[1]);if(c[1])setLastSpin(Number(c[1]));});},[]);
 async function choose(id:string){setSelected(id);await AsyncStorage.setItem('@vorqyne/frame-selected',id);try{const {data}=await supabase.auth.getUser();if(data.user)await supabase.from('profiles').update({frame_id:id}).eq('id',data.user.id);}catch{}}
 async function buy(f:any){if(owned.includes(f.id))return choose(f.id);
  Alert.alert('Keret vásárlása',`${f.name} · ${f.price} COIN`,[{text:'Mégsem',style:'cancel'},{text:'Megveszem',onPress:async()=>{const next=[...owned,f.id];setOwned(next);await AsyncStorage.setItem('@vorqyne/frames-owned',JSON.stringify(next));void choose(f.id);}}]);}
 function spin(){
  const remain=lastSpin+86400000-Date.now();
  if(remain>0){Alert.alert('Szerencsekerék',`Még ${Math.ceil(remain/3600000)} óra a következő ingyenes pörgetésig.`);return;}
  spinAnim.setValue(0);
  Animated.timing(spinAnim,{toValue:1,duration:3500,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start(async()=>{
   const r=Math.random();
   const won=r<0.45?'1 COIN':r<0.70?'3 COIN':r<0.85?'5 COIN':r<0.97?'Modern keret':'Prémium keret';
   setPrize(won);const now=Date.now();setLastSpin(now);await AsyncStorage.setItem('@vorqyne/wheel-last',String(now));
   if(won.includes('keret')){const id=won.startsWith('Prémium')?'prem1':'mid1';const next=[...new Set([...owned,id])];setOwned(next);await AsyncStorage.setItem('@vorqyne/frames-owned',JSON.stringify(next));}
  });
 }
 const rotate=spinAnim.interpolate({inputRange:[0,1],outputRange:['0deg','1440deg']});
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><ScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <Text style={{color:'white',fontSize:28,fontWeight:'900',marginVertical:14}}>Profilkép keretek</Text>
 <GlassCard style={{padding:20,alignItems:'center',marginBottom:18}}>
  <Text style={{color:'white',fontWeight:'900',fontSize:18}}>Szerencsekerék</Text>
  <Text style={{color:C.muted,marginTop:4}}>Ingyenes pörgetés 24 óránként</Text>
  <Animated.View style={{marginVertical:16,transform:[{rotate}]}}><Image source={wheelArtwork} style={{width:230,height:230,borderRadius:115}}/></Animated.View>
  {!!prize&&<Text style={{color:'#F6C453',fontWeight:'900',marginBottom:10}}>Nyertél: {prize}</Text>}
  <TouchableOpacity onPress={spin} style={{backgroundColor:'#8B35F2',borderRadius:16,paddingHorizontal:28,paddingVertical:14}}><Text style={{color:'white',fontWeight:'900'}}>Pörgetés ingyen</Text></TouchableOpacity>
 </GlassCard>
 {['Alap dizájnos','Közepes','Haladó','Prémium'].map(group=><View key={group}>
  <Text style={{color:C.cyan,fontWeight:'900',marginVertical:12}}>{group}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
  {FRAMES.filter(f=>f.group===group).map(f=><TouchableOpacity key={f.id} onPress={()=>buy(f)} style={{width:'47%',backgroundColor:'#120E24',borderRadius:20,padding:16,alignItems:'center',borderWidth:selected===f.id?2:1,borderColor:selected===f.id?f.color:C.line}}>
   <View style={{width:74,height:74,borderRadius:37,borderWidth:group==='Prémium'?6:4,borderColor:f.color,backgroundColor:'#24163F',alignItems:'center',justifyContent:'center',shadowColor:f.color,shadowOpacity:group==='Prémium'?0.9:0.3,shadowRadius:16,elevation:8}}>
    <Image source={group==='Prémium'?frameArtwork:group==='Haladó'?frameAdv:group==='Közepes'?frameMid:frameBasic} style={{width:66,height:66,borderRadius:33}}/>
   </View>
   <Text style={{color:'white',fontWeight:'900',marginTop:10,textAlign:'center'}}>{f.name}</Text>
   <Text style={{color:C.muted,marginTop:4}}>{owned.includes(f.id)?(selected===f.id?'Kiválasztva':'Leltárban · választás'):f.price+' COIN'}</Text>
  </TouchableOpacity>)}
  </View></View>)}
 </ScrollView></SafeAreaView>;
}
