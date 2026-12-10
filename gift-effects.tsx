import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { C } from '@/lib/theme';
import { GiftArtwork, giftAccent, giftRarity } from '@/components/GiftArtwork';
import { Chip, H } from '@/components/PremiumUI';

type GiftItem = { id:string; name:string; coins:number; rarity:'premium'|'epic'|'legendary'; tagline:string; effect:string };
const CATALOG:GiftItem[] = [
 {id:'aether',name:'AETHER',coins:120,rarity:'premium',tagline:'Kozmikus energia',effect:'Lassan keringő fénygyűrű és pulzáló lila aura.'},
 {id:'prisma',name:'PRISMA',coins:250,rarity:'premium',tagline:'Kristálytiszta ragyogás',effect:'Forgó prizmavonalak és jeges cián csillanások.'},
 {id:'ignis',name:'IGNIS',coins:900,rarity:'epic',tagline:'A láng ereje',effect:'Forró narancs fényudvar és erőteljes pulzálás.'},
 {id:'velocity',name:'VELOCITY',coins:1800,rarity:'epic',tagline:'Fénysebesség',effect:'Gyorsuló orbitális pálya és kék fénycsíkok.'},
 {id:'noctis',name:'NOCTIS',coins:5000,rarity:'legendary',tagline:'Éjféli őrző',effect:'Lassú, mélylila holdfény és legendás aura.'},
 {id:'nexus',name:'NEXUS',coins:9000,rarity:'legendary',tagline:'A kapcsolódás ereje',effect:'Türkiz energiaháló és forgó fénycsomópontok.'},
];

export default function GiftEffects(){
 const [filter,setFilter]=useState('all');
 const items=useMemo(()=>filter==='all'?CATALOG:CATALOG.filter(g=>g.rarity===filter),[filter]);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <ScrollView contentContainerStyle={{paddingHorizontal:18,paddingTop:10,paddingBottom:40}} showsVerticalScrollIndicator={false}>
   <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/gifts')} style={{height:42,flexDirection:'row',alignItems:'center',gap:7}}>
    <Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text>
   </TouchableOpacity>
   <H title="Ajándék effektek" sub="A VORQYNE hat egyedi ajándéka. Válassz egyet, és nézd meg a saját animált grafikáját."/>
   <LinearGradient colors={['#3A1764','#17152D','#0B1020']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:17,borderRadius:22,borderWidth:1,borderColor:'#A855F788',marginBottom:17,overflow:'hidden'}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
     <View style={{width:48,height:48,borderRadius:16,backgroundColor:'#A855F733',borderWidth:1,borderColor:'#D8B4FE88',alignItems:'center',justifyContent:'center'}}><Ionicons name="sparkles" size={25} color="#E9D5FF"/></View>
     <View style={{flex:1}}><Text style={{color:'#E9D5FF',fontWeight:'900',fontSize:15}}>VORQYNE GIFT STUDIO</Text><Text style={{color:'#C7B7E5',fontSize:11,marginTop:4}}>Prémium vizuális kollekció · 6 egyedi design</Text></View>
    </View>
   </LinearGradient>
   <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:6}}>
    <Chip label="Összes" active={filter==='all'} onPress={()=>setFilter('all')}/>
    <Chip label="Prémium" active={filter==='premium'} onPress={()=>setFilter('premium')}/>
    <Chip label="Epikus" active={filter==='epic'} onPress={()=>setFilter('epic')}/>
    <Chip label="Legendás" active={filter==='legendary'} onPress={()=>setFilter('legendary')}/>
   </View>
   <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'}}>
    {items.map(item=>{
     const accent=giftAccent(item.id);
     return <TouchableOpacity key={item.id} activeOpacity={.86} onPress={()=>router.push({pathname:'/gift-details',params:{giftId:item.id}})} style={{width:'48%',minHeight:218,marginBottom:13,padding:13,borderRadius:22,borderWidth:1,borderColor:accent+'AA',backgroundColor:'#111526',alignItems:'center',justifyContent:'center',shadowColor:accent,shadowOpacity:.2,shadowRadius:14,elevation:4}}>
      <LinearGradient pointerEvents="none" colors={[accent+'22','#11152600']} style={{position:'absolute',top:0,left:0,right:0,height:94,borderTopLeftRadius:21,borderTopRightRadius:21}}/>
      <GiftArtwork id={item.id} size={96}/>
      <Text style={{color:C.white,fontSize:13,fontWeight:'900',letterSpacing:1,marginTop:11}}>{item.name}</Text>
      <Text style={{color:accent,fontSize:9,fontWeight:'900',letterSpacing:1.2,marginTop:4}}>{giftRarity(item.id)}</Text>
      <Text style={{color:C.muted,fontSize:10,marginTop:5,textAlign:'center'}}>{item.tagline}</Text>
      <View style={{marginTop:9,paddingHorizontal:11,paddingVertical:6,borderRadius:13,backgroundColor:'#080B16',borderWidth:1,borderColor:accent+'55',flexDirection:'row',alignItems:'center',gap:5}}>
       <Ionicons name="flash" size={12} color={C.gold}/><Text style={{color:C.gold,fontSize:10,fontWeight:'900'}}>{item.coins.toLocaleString('hu-HU')} COIN</Text>
      </View>
     </TouchableOpacity>;
    })}
   </View>
   <Text style={{color:C.muted,fontSize:10,lineHeight:16,textAlign:'center',marginTop:4}}>Az animált grafikák az alkalmazásban jelennek meg. A teljes, minden nézőnél megszólaló LIVE-hanghatás külön hangrendszer-integrációt igényel.</Text>
  </ScrollView>
 </SafeAreaView>;
}
