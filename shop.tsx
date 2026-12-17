import React from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import VorqyneDialog from '@/components/VorqyneDialog';
import {Image} from 'react-native';
import {shoeArtwork} from '@/components/ShopArtwork';
const PRODUCTS=[
 {name:'VORQYNE Póló',desc:'Neon V logó · Printful / SPOD',price:'24,99 €',icon:'shirt-outline',color:'#F02BAF'},
 {name:'VORQYNE Kapucnis',desc:'Prémium hímzett V · Printful',price:'44,99 €',icon:'shirt',color:'#A855F7'},
 {name:'VORQYNE Bögre',desc:'YOUR WORLD. YOUR STAGE.',price:'14,99 €',icon:'cafe-outline',color:'#38BDF8'},
 {name:'Telefontok',desc:'Neon rózsaszín-lila-kék V',price:'19,99 €',icon:'phone-portrait-outline',color:'#22D3EE'},
 {name:'Matrica csomag',desc:'V logó, keretek, ajándékok',price:'6,99 €',icon:'pricetag-outline',color:'#F6C453'},
 {name:'Sapka',desc:'Hímzett V logó',price:'22,99 €',icon:'happy-outline',color:'#FB7185'},
 {name:'Vászontáska',desc:'VORQYNE felirat',price:'16,99 €',icon:'bag-outline',color:'#34D399'},
 {name:'Gravírozott kulcstartó',desc:'Fém, gravírozott V logó',price:'12,99 €',icon:'key-outline',color:'#E879F9'},
 {name:'VORQYNE Deszkás cipő',desc:'YOUR WORLD. YOUR STAGE. · Printify',price:'59,99 €',icon:'footsteps-outline',color:'#F02BAF'},
 {name:'Jegyzetfüzet',desc:'Sötét prémium borító',price:'11,99 €',icon:'book-outline',color:'#818CF8'},
];
export default function Shop(){
 const [sel,setSel]=React.useState<any>(null);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><ScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <Text style={{color:'white',fontSize:28,fontWeight:'900',marginVertical:12}}>VORQYNE Bolt</Text>
 <Text style={{color:C.muted,marginBottom:16}}>Európai gyártás rendelésre · Printful · Gelato · SPOD</Text>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
 {PRODUCTS.map(p=><TouchableOpacity key={p.name} onPress={()=>setSel(p)} style={{width:'47%'}}><GlassCard style={{padding:16,alignItems:'center'}}>
  {p.name.includes('cipő')?<Image source={shoeArtwork} style={{width:120,height:90,borderRadius:14}} resizeMode="cover"/>:<View style={{width:76,height:76,borderRadius:38,backgroundColor:'#1B1233',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:p.color}}><Ionicons name={p.icon as any} size={36} color={p.color}/></View>}
  <Text style={{color:'white',fontWeight:'900',marginTop:10,textAlign:'center'}}>{p.name}</Text>
  <Text style={{color:C.muted,fontSize:12,marginTop:4,textAlign:'center'}}>{p.desc}</Text>
  <Text style={{color:'#F6C453',fontWeight:'900',marginTop:8}}>{p.price}</Text>
 </GlassCard></TouchableOpacity>)}
 </View>
 <VorqyneDialog visible={!!sel} title={sel?.name||''} message={sel?sel.desc+' · '+sel.price+'\nHamarosan rendelhető európai gyártással.':''} options={[{label:'Értem',icon:'checkmark',onPress:()=>setSel(null)}]} onClose={()=>setSel(null)}/>
 </ScrollView></SafeAreaView>;
}
