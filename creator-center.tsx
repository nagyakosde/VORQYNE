import React,{useCallback,useState} from 'react';
import {SafeAreaView,View,Text,TouchableOpacity,ScrollView,ActivityIndicator,Alert} from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {router,useFocusEffect} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard,H} from '@/components/PremiumUI';
import {CoinMark} from './Brand';
import {supabase} from './supabase';
import {PrimaryNav} from '@/components/PrimaryNav';
import { PullRefreshScrollView } from '@/components/PullRefresh';

export default function CreatorCenter(){
 const [balance,setBalance]=useState(0),[earned,setEarned]=useState(0),[events,setEvents]=useState<any[]>([]),[loading,setLoading]=useState(true);
 const load=useCallback(async()=>{
  setLoading(true);const {data:auth}=await supabase.auth.getUser();
  if(!auth.user){setBalance(0);setEarned(0);setEvents([]);setLoading(false);return;}
  const [{data:wallet},{data:ledger,error:ledgerError},{data:gifts,error:giftsError}]=await Promise.all([
   supabase.from('coin_wallets').select('balance').eq('user_id',auth.user.id).maybeSingle(),
   supabase.from('coin_transactions').select('delta,transaction_type,description,created_at').eq('user_id',auth.user.id).eq('transaction_type','gift_received').order('created_at',{ascending:false}).limit(100),
   supabase.from('gift_events').select('id,sender_id,gift_id,quantity,coins_total,created_at').eq('receiver_id',auth.user.id).order('created_at',{ascending:false}).limit(10)
  ]);
  if(ledgerError||giftsError)Alert.alert('Alkotói központ','Nem sikerült minden bevételi adatot betölteni.');
  setBalance(Number(wallet?.balance||0));setEarned((ledger??[]).reduce((sum,row)=>sum+Number(row.delta||0),0));setEvents(gifts??[]);setLoading(false);
 },[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 const Row=({icon,label,route}:{icon:any,label:string,route:string})=><TouchableOpacity onPress={()=>router.push(route as any)} style={{flexDirection:'row',alignItems:'center',paddingVertical:15,borderBottomWidth:1,borderBottomColor:C.line}}><Ionicons name={icon} size={21} color={C.purple}/><Text style={{color:C.white,fontWeight:'800',marginLeft:12,flex:1}}>{label}</Text><Ionicons name="chevron-forward" size={19} color={C.muted}/></TouchableOpacity>;
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><PullRefreshScrollView contentContainerStyle={{padding:18,paddingBottom:140}}>
  <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/profile')}><Ionicons name="chevron-back" size={25} color={C.white}/></TouchableOpacity>
  <H title="Alkotói központ" sub="Ajándékok, közösségi támogatás és elszámolás."/>
  {loading?<ActivityIndicator color={C.purple} style={{margin:30}}/>:<>
   <GlassCard style={{backgroundColor:'#172837',borderColor:C.purple}}>
    <Text style={{color:C.muted,fontSize:11,fontWeight:'800'}}>JELENLEGI COIN-EGYENLEG</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:9,marginTop:8}}><CoinMark size={34}/><Text style={{color:C.white,fontSize:29,fontWeight:'900'}}>{balance.toLocaleString('hu-HU')}</Text></View>
    <Text style={{color:C.muted,fontSize:11,marginTop:7}}>Fogadott ajándékok jóváírt COIN-értéke: {earned.toLocaleString('hu-HU')} COIN</Text>
   </GlassCard>
   <GlassCard><Text style={{color:C.white,fontWeight:'900'}}>Fontos az elszámolásról</Text><Text style={{color:C.muted,fontSize:12,lineHeight:18,marginTop:7}}>Ez a nézet jelenleg a pénztárca COIN-adatait mutatja. Nem készpénzben kifizethető egyenleg, és nem indít kifizetést. A pénzbeli alkotói jutalom és a kifizetési rendszer külön fejlesztést és jogi/pénzügyi beállítást igényel.</Text></GlassCard>
   <GlassCard>
    <Row icon="receipt-outline" label="Tranzakciós előzmények" route="/transactions"/>
    <Row icon="stats-chart-outline" label="Statisztikák" route="/stats"/>
    <Row icon="wallet-outline" label="COIN-pénztárca" route="/wallet"/>
   </GlassCard>
   <Text style={{color:C.white,fontSize:16,fontWeight:'900',marginTop:8,marginBottom:10}}>Legutóbbi ajándékok</Text>
   {events.length?events.map(e=><GlassCard key={e.id} style={{flexDirection:'row',alignItems:'center'}}><Ionicons name="gift" size={23} color={C.pink}/><View style={{marginLeft:12,flex:1}}><Text style={{color:C.white,fontWeight:'800'}}>{e.gift_id} · ×{e.quantity}</Text><Text style={{color:C.muted,fontSize:11,marginTop:3}}>{new Date(e.created_at).toLocaleString('hu-HU')}</Text></View><Text style={{color:C.gold,fontWeight:'900'}}>+{Number(e.coins_total).toLocaleString('hu-HU')}</Text></GlassCard>):<GlassCard><Text style={{color:C.muted}}>Még nem kaptál ajándékot.</Text></GlassCard>}
  </>}
 </PullRefreshScrollView><PrimaryNav/></SafeAreaView>;
}
