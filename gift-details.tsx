import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { C } from '@/lib/theme';
import { GiftArtwork, giftAccent, giftRarity } from '@/components/GiftArtwork';
import { supabase } from './supabase';
import { GlowButton } from '@/components/PremiumUI';
import { PullRefreshScrollView } from '@/components/PullRefresh';

const CATALOG:Record<string,{name:string;coins:number;tagline:string;effect:string;description:string}> = {
 'neon-rozsa':{name:'Neon Rózsa',coins:5,tagline:'Világító rózsa',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Neon rózsaszín-lila rózsa, amellyel gyorsan megköszönheted az élőző pillanatát.'},
 'csillagpor-kave':{name:'Csillagpor Kávé',coins:10,tagline:'Csillogó kávé',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Csillagporral szórt kávé az élőzőnek, egy nyugodt, kedves pillanatra.'},
 'holdfeny-lufi':{name:'Holdfény Lufi',coins:15,tagline:'Hold alakú lufi',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Arany holdfényben úszó lufi az esti LIVE hangulatához.'},
 szivfeny:{name:'Szívfény',coins:20,tagline:'Üveg szív neon fénnyel',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Rózsaszín-lila üveg szív, amely melegen világít az élőző felé.'},
 tapsvihar:{name:'Tapsvihar',coins:25,tagline:'Arany taps',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Arany tapsoló kezek, amikor az élőző igazán megérdemli az elismerést.'},
 'konfetti-agyu':{name:'Konfetti Ágyú',coins:30,tagline:'Színes ünneplés',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Színes konfettit lövő kis ágyú a vidám LIVE pillanatokhoz.'},
 'neon-mikrofon':{name:'Neon Mikrofon',coins:40,tagline:'Világító mikrofon',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Rózsaszín-kék neon mikrofon énekeseknek és beszélgetős élőzőknek.'},
 fenykorona:{name:'Fénykorona',coins:50,tagline:'Lebegő neon korona',effect:'Egyszerű megjelenés LIVE adásban, különleges animáció nélkül.',description:'Arany-lila fénykorona, amellyel megkoronázhatod az élőző teljesítményét.'},
 aether:{name:'AETHER',coins:120,tagline:'Kozmikus energia',effect:'Lassan keringő fénygyűrű és pulzáló lila aura.',description:'Egy elegáns, kozmikus ajándék, amely finom, mégis látványos fényudvarral emeli ki a pillanatot.'},
 prisma:{name:'PRISMA',coins:250,tagline:'Kristálytiszta ragyogás',effect:'Forgó prizmavonalak és jeges cián csillanások.',description:'Geometrikus kristályforma, hideg fények és gyorsan megcsillanó prizmavonalak.'},
 ignis:{name:'IGNIS',coins:900,tagline:'A láng ereje',effect:'Forró narancs fényudvar és erőteljes pulzálás.',description:'Tüzes, energikus megjelenés azokhoz a pillanatokhoz, amelyek igazán megérdemlik a figyelmet.'},
 velocity:{name:'VELOCITY',coins:1800,tagline:'Fénysebesség',effect:'Gyorsuló orbitális pálya és kék fénycsíkok.',description:'Dinamikus, futurisztikus rakéta-hangulat, erőteljes kék fénycsíkokkal.'},
 noctis:{name:'NOCTIS',coins:5000,tagline:'Éjféli őrző',effect:'Lassú, mélylila holdfény és legendás aura.',description:'Sötét, titokzatos, legendás ajándék, mélylila fényekkel és éjféli hangulattal.'},
 nexus:{name:'NEXUS',coins:9000,tagline:'A kapcsolódás ereje',effect:'Türkiz energiaháló és forgó fénycsomópontok.',description:'A VORQYNE kollekció csúcsa: összekapcsolódó energiavonalak és ragyogó türkiz aura.'},
};

export default function GiftDetails(){
 const params=useLocalSearchParams<{giftId?:string}>();
 const rawId=typeof params.giftId==='string'?params.giftId:'';
 const base=CATALOG[rawId];
 const [live,setLive]=useState<{name:string;coin_cost:number;rarity?:string;asset_url?:string|null}|null>(null);
 useEffect(()=>{let alive=true;if(!rawId)return;
  void supabase.from('gifts').select('name,coin_cost,rarity,asset_url').eq('id',rawId).eq('active',true).maybeSingle()
   .then(({data})=>{if(alive&&data)setLive(data as any);});
  return()=>{alive=false;};},[rawId]);
 const gift={name:live?.name??base?.name??'Ajándék',coins:live?.coin_cost??base?.coins??0,
  tagline:base?.tagline??'Egyedi VORQYNE ajándék',effect:base?.effect??'Megjelenés LIVE adásban, egységes belépő és eltűnő animációval.',
  description:base?.description??'Saját készítésű VORQYNE ajándék, amely LIVE adásban küldhető.'};
 const id=rawId||'aether';
 const accent=giftAccent(id);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <PullRefreshScrollView contentContainerStyle={{padding:18,paddingBottom:40}} showsVerticalScrollIndicator={false}>
   <TouchableOpacity onPress={()=>router.back()} style={{height:44,flexDirection:'row',alignItems:'center',gap:7}}>
    <Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza az ajándékokhoz</Text>
   </TouchableOpacity>
   <LinearGradient colors={[giftAccent(id)+'55','#17152D','#090D1B']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:28,borderWidth:1,borderColor:accent+'AA',padding:24,alignItems:'center',marginTop:14,overflow:'hidden'}}>
    <View style={{position:'absolute',top:-70,width:230,height:230,borderRadius:120,backgroundColor:accent+'22'}}/>
    <Text style={{color:accent,fontSize:10,fontWeight:'900',letterSpacing:2}}>VORQYNE GIFT STUDIO</Text>
    <View style={{marginVertical:22}}><GiftArtwork id={id} name={gift.name} size={210} assetUrl={live?.asset_url} rarity={live?.rarity}/></View>
    <Text style={{color:C.white,fontSize:25,fontWeight:'900',letterSpacing:2}}>{gift.name}</Text>
    <Text style={{color:accent,fontSize:10,fontWeight:'900',letterSpacing:1.5,marginTop:7}}>{giftRarity(id,gift.name,live?.rarity)}</Text>
    <Text style={{color:C.muted,fontSize:13,marginTop:9,textAlign:'center'}}>{gift.tagline}</Text>
    <View style={{marginTop:18,backgroundColor:'#080B16AA',borderWidth:1,borderColor:accent+'66',borderRadius:16,paddingHorizontal:18,paddingVertical:10,flexDirection:'row',alignItems:'center',gap:8}}>
     <Ionicons name="flash" size={17} color={C.gold}/><Text style={{color:C.gold,fontWeight:'900',fontSize:16}}>{gift.coins.toLocaleString('hu-HU')} COIN</Text>
    </View>
   </LinearGradient>
   <View style={{backgroundColor:C.panel,borderRadius:20,borderWidth:1,borderColor:'#51416F',padding:17,marginTop:16}}>
    <Text style={{color:C.white,fontSize:16,fontWeight:'900'}}>Az ajándék története</Text>
    <Text style={{color:C.muted,fontSize:13,lineHeight:21,marginTop:8}}>{gift.description}</Text>
    <View style={{height:1,backgroundColor:'#FFFFFF18',marginVertical:14}}/>
    <Text style={{color:accent,fontSize:10,fontWeight:'900',letterSpacing:1.2}}>VIZUÁLIS EFFEKT</Text>
    <Text style={{color:C.white,fontSize:13,lineHeight:20,marginTop:6}}>{gift.effect}</Text>
   </View>
   <GlowButton title="VISSZA AZ AJÁNDÉKBOLTHOZ" icon="gift" onPress={()=>router.replace('/gifts')}/>
  </PullRefreshScrollView>
 </SafeAreaView>;
}
