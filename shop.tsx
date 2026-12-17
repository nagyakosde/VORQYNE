import React from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,Image} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import VorqyneDialog from '@/components/VorqyneDialog';
import {productLogo} from '@/components/ProductLogo';
import {shopIcons} from '@/components/ShopIcons';
const CATS=[
 {name:'Ruházat',items:[['VORQYNE Póló','24,99 €',1],['VORQYNE Kapucnis','44,99 €',2],['Sapka','22,99 €',3]]},
 {name:'Cipő',items:[['VORQYNE Deszkás cipő','59,99 €',0]]},
 {name:'Ajándéktárgyak',items:[['VORQYNE Bögre','14,99 €',4],['Telefontok','19,99 €',5],['Matrica csomag','6,99 €',6],['Gravírozott kulcstartó','12,99 €',7]]},
];
export default function Shop(){
 const [sel,setSel]=React.useState<any>(null);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><ScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <View style={{marginTop:14,borderRadius:28,padding:24,backgroundColor:'#160B2E',borderWidth:1,borderColor:'#F02BAF',alignItems:'center'}}>
  <Image source={productLogo} style={{width:150,height:110}} resizeMode="contain"/>
  <Text style={{color:'white',fontSize:30,fontWeight:'900',letterSpacing:3}}>VORQYNE</Text>
  <Text style={{color:'#F02BAF',fontWeight:'900',letterSpacing:2,marginTop:6}}>YOUR WORLD. YOUR STAGE.</Text>
  <Text style={{color:C.muted,marginTop:8}}>Modern márkabolt · Európai gyártás</Text>
 </View>
 {CATS.map(cat=><View key={cat.name}>
  <Text style={{color:C.cyan,fontSize:20,fontWeight:'900',marginTop:24,marginBottom:12}}>{cat.name}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
  {cat.items.map((p:any)=><TouchableOpacity key={p[0]} onPress={()=>setSel(p)} style={{width:'47%'}}><GlassCard style={{padding:12,alignItems:'center'}}>
   <Image source={shopIcons[p[2]%shopIcons.length]} style={{width:'100%',height:130,borderRadius:16}} resizeMode="cover"/>
   <Text style={{color:'white',fontWeight:'900',marginTop:10,textAlign:'center'}}>{p[0]}</Text>
   <Text style={{color:'#F6C453',fontWeight:'900',marginTop:6}}>{p[1]}</Text>
  </GlassCard></TouchableOpacity>)}
  </View></View>)}
 <VorqyneDialog visible={!!sel} title={sel?.[0]||''} message={sel?sel[1]+'\nMéretek: '+(sel[0].includes('cipő')?'40 · 41 · 42 · 43 · 44 · 45':sel[0].includes('Póló')||sel[0].includes('Kapucnis')?'S · M · L · XL · XXL':'Egy méret')+'\n3D előnézet logóval hamarosan a termékoldalon.\nHamarosan rendelhető európai gyártással.':''} options={[{label:'Értem',icon:'checkmark',onPress:()=>setSel(null)}]} onClose={()=>setSel(null)}/>
 </ScrollView></SafeAreaView>;
}
