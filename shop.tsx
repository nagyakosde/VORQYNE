import React from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,Image,Modal} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import VorqyneDialog from '@/components/VorqyneDialog';
import {productLogo} from '@/components/ProductLogo';
import {shopIcons} from '@/components/ShopIcons';
import {shopModels} from '@/components/ShopModel';
import {shopModelsFemale} from '@/components/ShopModelFemale';
import {shopGiftModels} from '@/components/ShopGiftModels';
import {shopCarSticker} from '@/components/ShopCarSticker';
const CATS=[
 {name:'Ruházat',items:[['VORQYNE Póló','14,00 €',1],['VORQYNE Kapucnis','25,50 €',2],['VORQYNE Sapka','19,00 €',3]]},
 {name:'Ajándéktárgyak',items:[['VORQYNE Bögre','7,50 €',4],['VORQYNE iPhone tok','21,50 €',5],['VORQYNE Samsung tok','21,50 €',5]]},
 {name:'Matrica',items:[['VORQYNE Matrica fehér','3,00 €',6],['VORQYNE Matrica fekete','3,00 €',6],['VORQYNE Matrica lila','3,00 €',6],['VORQYNE Matrica kék','3,00 €',6]]},
];
export default function Shop(){
 const [sel,setSel]=React.useState<any>(null); const [size,setSize]=React.useState('M'); const [qty,setQty]=React.useState(1); const [zoomSrc,setZoomSrc]=React.useState<any>(null); const [page,setPage]=React.useState(0); const [cart,setCart]=React.useState<any[]>([]); const [showCart,setShowCart]=React.useState(false);
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><ScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <View style={{marginTop:14,borderRadius:28,padding:24,backgroundColor:'#160B2E',borderWidth:1,borderColor:'#F02BAF',alignItems:'center'}}>
  <Image source={productLogo} style={{width:150,height:110}} resizeMode="contain"/>
  <Text style={{color:'white',fontSize:30,fontWeight:'900',letterSpacing:3}}>VORQYNE</Text>
  <Text style={{color:'#F02BAF',fontWeight:'900',letterSpacing:2,marginTop:6}}>YOUR WORLD. YOUR STAGE.</Text>
  <Text style={{color:C.muted,marginTop:8}}>Webshop · Európai gyártás</Text>
 </View>
 <TouchableOpacity onPress={()=>setShowCart(!showCart)} style={{marginTop:16,backgroundColor:'#241443',borderRadius:16,padding:14,alignItems:'center'}}><Text style={{color:'white',fontWeight:'900'}}>Kosaram ({cart.length})</Text></TouchableOpacity>{showCart&&<View style={{marginTop:12,backgroundColor:'#160B2E',borderRadius:16,padding:16}}>{cart.length===0?<Text style={{color:C.muted}}>A kosarad üres.</Text>:cart.map((c,i)=><View key={i} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}><Text style={{color:'white',flex:1}}>{c.name} · {c.size} · {c.qty} db · {c.price}</Text><TouchableOpacity onPress={()=>setCart(cart.map((x,j)=>j===i?{...x,qty:Math.max(1,x.qty-1)}:x))}><Text style={{color:'white',fontSize:20,marginHorizontal:6}}>-</Text></TouchableOpacity><TouchableOpacity onPress={()=>setCart(cart.map((x,j)=>j===i?{...x,qty:x.qty+1}:x))}><Text style={{color:'white',fontSize:20,marginHorizontal:6}}>+</Text></TouchableOpacity><TouchableOpacity onPress={()=>setCart(cart.filter((_,j)=>j!==i))}><Text style={{color:'#FF5A7A',fontWeight:'900'}}>Törlés</Text></TouchableOpacity></View>)}{cart.length>0&&<TouchableOpacity onPress={()=>alert('Rendelés: fizetési kapcsolat bekötése folyamatban.')} style={{marginTop:12,backgroundColor:'#F02BAF',borderRadius:14,padding:12,alignItems:'center'}}><Text style={{color:'white',fontWeight:'900'}}>Rendelés leadása</Text></TouchableOpacity>}{cart.length>0&&<TouchableOpacity onPress={()=>setCart([])} style={{marginTop:10}}><Text style={{color:'#FF5A7A',fontWeight:'900'}}>Kosár ürítése</Text></TouchableOpacity>}<Text style={{color:C.muted,marginTop:8}}>Szállítási költség rendeléskor kerül kiszámításra{cart.length>0?'\nVégösszeg szállítási költséggel: '+(cart.reduce((s,c)=>s+parseFloat(c.price.replace(',','.'))*c.qty,0)+4.99).toFixed(2).replace('.',',')+' €':''}</Text></View>}{CATS.map(cat=><View key={cat.name}>
  <Text style={{color:C.cyan,fontSize:20,fontWeight:'900',marginTop:24,marginBottom:12}}>{cat.name}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
  {cat.items.map((p:any)=><TouchableOpacity key={p[0]} onPress={()=>{setSel(p);setZoomSrc(null);setPage(0);}} style={{width:'47%'}}><GlassCard style={{padding:12,alignItems:'center'}}>
   <Image source={shopIcons[p[2]%shopIcons.length]} style={{width:'100%',height:130,borderRadius:16}} resizeMode="contain"/>
   <Text style={{color:'white',fontWeight:'900',marginTop:10,textAlign:'center'}}>{p[0]}</Text>
   <Text style={{color:'#F6C453',fontWeight:'900',marginTop:6}}>{p[1]}</Text>
  </GlassCard></TouchableOpacity>)}
  </View></View>)}
 {sel&&<Modal visible transparent animationType="slide"><View style={{flex:1,justifyContent:'center',padding:18,backgroundColor:'rgba(0,0,0,0.75)'}}><View style={{backgroundColor:'#160B2E',borderRadius:24,padding:18,borderWidth:1,borderColor:'#F02BAF'}}>
  <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e=>setPage(Math.round(e.nativeEvent.contentOffset.x/300))} style={{width:300}}><TouchableOpacity onPress={()=>setZoomSrc(shopIcons[sel[2]%shopIcons.length])}><Image source={shopIcons[sel[2]%shopIcons.length]} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/></TouchableOpacity><TouchableOpacity onPress={()=>setZoomSrc(shopModels[sel[2]%shopModels.length])}><Image source={shopModels[sel[2]%shopModels.length]} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/></TouchableOpacity><TouchableOpacity onPress={()=>setZoomSrc(sel[2]>=4?shopGiftModels[[0,2,3,1][sel[2]-4]]:shopModelsFemale[sel[2]%shopModelsFemale.length])}><Image source={sel[2]>=4?shopGiftModels[[0,2,3,1][sel[2]-4]]:shopModelsFemale[sel[2]%shopModelsFemale.length]} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/></TouchableOpacity>{sel[0].includes('Matrica')&&<TouchableOpacity onPress={()=>setZoomSrc(shopCarSticker)}><Image source={shopCarSticker} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/></TouchableOpacity>}</ScrollView><Text style={{color:C.muted,textAlign:'center',marginTop:8}}>Lapozz oldalra · Koppints a kép nagyításához</Text>
  <Text style={{color:'white',fontSize:22,fontWeight:'900',marginTop:14}}>{sel[0]}</Text>
  <Text style={{color:'#F6C453',fontWeight:'900',marginTop:6}}>{sel[1]}</Text>
  <Text style={{color:C.muted,marginTop:10}}>Méret</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8}}>{(sel[0].includes('cipő')?['40','41','42','43','44','45']:sel[0].includes('Póló')||sel[0].includes('Kapucnis')?['S','M','L','XL','XXL']:sel[0].includes('matrica')?['10 cm','20 cm','30 cm','40 cm','50 cm']:['Egy méret']).map(s=><TouchableOpacity key={s} onPress={()=>setSize(s)} style={{paddingHorizontal:14,paddingVertical:8,borderRadius:20,backgroundColor:size===s?'#F02BAF':'#241443'}}><Text style={{color:'white',fontWeight:'900'}}>{s}</Text></TouchableOpacity>)}</View>
  <View style={{flexDirection:'row',alignItems:'center',gap:16,marginTop:16}}><Text style={{color:C.muted}}>Darab</Text><TouchableOpacity onPress={()=>setQty(Math.max(1,qty-1))}><Text style={{color:'white',fontSize:24}}>-</Text></TouchableOpacity><Text style={{color:'white',fontWeight:'900'}}>{qty}</Text><TouchableOpacity onPress={()=>setQty(qty+1)}><Text style={{color:'white',fontSize:24}}>+</Text></TouchableOpacity></View>
  <TouchableOpacity onPress={()=>{setCart([...cart,{name:sel[0],price:sel[1],size,qty}]);setZoomSrc(null);setSel(null);}} style={{marginTop:18,backgroundColor:'#F02BAF',borderRadius:16,padding:14,alignItems:'center'}}><Text style={{color:'white',fontWeight:'900'}}>Kosárba</Text></TouchableOpacity><TouchableOpacity onPress={()=>{setZoomSrc(null);setSel(null);}} style={{marginTop:10,backgroundColor:'#7C3AED',borderRadius:16,padding:14,alignItems:'center'}}><Text style={{color:'white',fontWeight:'900'}}>Bezárás</Text></TouchableOpacity>
 </View>{zoomSrc&&<TouchableOpacity activeOpacity={1} onPress={()=>setZoomSrc(null)} style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,0.96)',alignItems:'center',justifyContent:'center'}}><Image source={zoomSrc} style={{width:'100%',height:'88%'}} resizeMode="contain"/><Text style={{color:C.muted,marginTop:12}}>Koppints a visszakicsinyítéshez</Text></TouchableOpacity>}</View></Modal>}
 </ScrollView></SafeAreaView>;
}
