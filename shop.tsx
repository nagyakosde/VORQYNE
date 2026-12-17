import React from 'react';
import {SafeAreaView,ScrollView,View,Text,TouchableOpacity,Image,Modal} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import {
  SHOP_CATEGORIES,
  SHOP_PRODUCTS,
  SHOP_SHOE_TYPES,
  addToCart,
  cartCount,
  cartLineDetails,
  cartSubtotalCents,
  formatEuro,
  formatPriceRange,
  removeFromCart,
  sanitizeCart,
  updateCartQuantity,
} from '@/lib/shopCatalog';

const CART_STORAGE_KEY='@vorqyne/shop-cart-v1';

type CartItem={productId:string;variantId:string;colorId:string;quantity:number};

export default function Shop(){
  const [selected,setSelected]=React.useState<any>(null);
  const [variantId,setVariantId]=React.useState('');
  const [colorId,setColorId]=React.useState('');
  const [shoeInfo,setShoeInfo]=React.useState<any>(null);
  const [qty,setQty]=React.useState(1);
  const [zoomSrc,setZoomSrc]=React.useState<any>(null);
  const [cart,setCart]=React.useState<CartItem[]>([]);
  const [cartLoaded,setCartLoaded]=React.useState(false);
  const [showCart,setShowCart]=React.useState(false);
  const [checkoutDialog,setCheckoutDialog]=React.useState(false);

  React.useEffect(()=>{
    let alive=true;
    AsyncStorage.getItem(CART_STORAGE_KEY)
      .then(raw=>{
        if(!alive)return;
        try{setCart(sanitizeCart(raw?JSON.parse(raw):[]));}catch{setCart([]);}
      })
      .catch(()=>{if(alive)setCart([]);})
      .finally(()=>{if(alive)setCartLoaded(true);});
    return()=>{alive=false;};
  },[]);

  React.useEffect(()=>{
    if(cartLoaded)AsyncStorage.setItem(CART_STORAGE_KEY,JSON.stringify(cart)).catch(()=>{});
  },[cart,cartLoaded]);

  const lines=cartLineDetails(cart);
  const totalQuantity=cartCount(cart);
  const subtotal=cartSubtotalCents(cart);

  function openProduct(product:any){
    setSelected(product);
    setVariantId(product.variants[0]?.id||'');
    setColorId(product.colorOptions?.[0]?.id||'');
    setQty(1);
    setZoomSrc(null);
  }

  function closeProduct(){
    setZoomSrc(null);
    setSelected(null);
  }

  function addSelectedToCart(){
    if(!selected||!variantId)return;
    setCart(current=>addToCart(current,selected.id,variantId,qty,colorId));
    closeProduct();
    setShowCart(true);
  }

  function thirdImage(product:any){
    if(product.categoryId==='stickers')return shopGiftModels[1];
    if(product.id==='winged-v-mug')return shopGiftModels[0];
    if(product.id.includes('case'))return shopGiftModels[2];
    return shopModelsFemale[product.imageIndex%shopModelsFemale.length];
  }

  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
    <ScrollView contentContainerStyle={{padding:18,paddingBottom:40}}>
      <TouchableOpacity accessibilityLabel="Vissza" onPress={()=>router.back()}>
        <Ionicons name="chevron-back" size={26} color="white"/>
      </TouchableOpacity>

      <View style={{marginTop:14,borderRadius:28,padding:24,backgroundColor:'#160B2E',borderWidth:1,borderColor:'#F02BAF',alignItems:'center'}}>
        <Image source={productLogo} style={{width:150,height:110}} resizeMode="contain"/>
        <Text style={{color:'white',fontSize:30,fontWeight:'900',letterSpacing:3}}>VORQYNE</Text>
        <Text style={{color:'#F02BAF',fontWeight:'900',letterSpacing:2,marginTop:6}}>YOUR WORLD. YOUR STAGE.</Text>
        <Text style={{color:C.muted,marginTop:8}}>Webshop · Európai gyártás</Text>
        <Text style={{color:'#FFD166',fontWeight:'800',marginTop:8,textAlign:'center'}}>Előkészített webshop · a rendelés hamarosan nyílik</Text>
      </View>

      <TouchableOpacity onPress={()=>setShowCart(!showCart)} style={{marginTop:16,backgroundColor:'#241443',borderRadius:16,padding:14,alignItems:'center'}}>
        <Text style={{color:'white',fontWeight:'900'}}>Kosaram ({totalQuantity})</Text>
      </TouchableOpacity>

      {showCart&&<View style={{marginTop:12,backgroundColor:'#160B2E',borderRadius:16,padding:16}}>
        {lines.length===0?<Text style={{color:C.muted}}>A kosarad üres.</Text>:lines.map((line:any)=><View key={`${line.productId}-${line.variantId}-${line.colorId}`} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
          <Text style={{color:'white',flex:1}}>{line.product.name} · {line.color.label} · {line.variant.label} · {line.quantity} db · {formatEuro(line.product.priceMinCents*line.quantity)}</Text>
          <TouchableOpacity accessibilityLabel="Darabszám csökkentése" onPress={()=>setCart(current=>updateCartQuantity(current,line.productId,line.variantId,line.quantity-1,line.colorId))}>
            <Text style={{color:'white',fontSize:20,marginHorizontal:6}}>-</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityLabel="Darabszám növelése" onPress={()=>setCart(current=>updateCartQuantity(current,line.productId,line.variantId,line.quantity+1,line.colorId))}>
            <Text style={{color:'white',fontSize:20,marginHorizontal:6}}>+</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={()=>setCart(current=>removeFromCart(current,line.productId,line.variantId,line.colorId))}>
            <Text style={{color:'#FF5A7A',fontWeight:'900'}}>Törlés</Text>
          </TouchableOpacity>
        </View>)}
        {lines.length>0&&<>
          <Text style={{color:'white',fontWeight:'900',marginTop:6}}>Részösszeg kezdő árakkal: {formatEuro(subtotal)}</Text>
          <Text style={{color:C.muted,marginTop:6}}>A pontos változatár és a szállítási költség a rendelés megnyitásakor, fizetés előtt kerül kiszámításra.</Text>
          <TouchableOpacity onPress={()=>setCheckoutDialog(true)} style={{marginTop:12,backgroundColor:'#F02BAF',borderRadius:14,padding:12,alignItems:'center'}}>
            <Text style={{color:'white',fontWeight:'900'}}>Rendelés leadása</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={()=>setCart([])} style={{marginTop:10}}>
            <Text style={{color:'#FF5A7A',fontWeight:'900'}}>Kosár ürítése</Text>
          </TouchableOpacity>
        </>}
      </View>}

      {SHOP_CATEGORIES.map((category:any)=><View key={category.id}>
        <Text style={{color:C.cyan,fontSize:20,fontWeight:'900',marginTop:24,marginBottom:12}}>{category.name}</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
          {SHOP_PRODUCTS.filter((product:any)=>product.categoryId===category.id).map((product:any)=><TouchableOpacity key={product.id} onPress={()=>openProduct(product)} style={{width:'47%'}}>
            <GlassCard style={{padding:12,alignItems:'center'}}>
              <Image source={shopIcons[product.imageIndex%shopIcons.length]} style={{width:'100%',height:130,borderRadius:16}} resizeMode="contain"/>
              <Text style={{color:'white',fontWeight:'900',marginTop:10,textAlign:'center'}}>{product.name}</Text>
              <Text style={{color:'#F6C453',fontWeight:'900',marginTop:6}}>{formatPriceRange(product)}</Text>
            </GlassCard>
          </TouchableOpacity>)}
          {category.id==='shoes'&&SHOP_SHOE_TYPES.map((shoe:any)=><TouchableOpacity key={shoe.id} onPress={()=>setShoeInfo(shoe)} style={{width:'47%'}}>
            <GlassCard style={{padding:12,alignItems:'center'}}>
              <View style={{width:'100%',height:130,borderRadius:16,overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
                <Image source={shopIcons[shoe.imageIndex%shopIcons.length]} style={{position:'absolute',width:'100%',height:'100%'}} resizeMode="contain"/>
                <View style={{backgroundColor:'rgba(5,2,16,0.58)',borderRadius:22,paddingHorizontal:10,paddingVertical:4,borderWidth:1,borderColor:'rgba(240,43,175,0.55)'}}>
                  <Image source={productLogo} style={{width:76,height:56}} resizeMode="contain"/>
                </View>
              </View>
              <Text style={{color:'white',fontWeight:'900',marginTop:10,textAlign:'center'}}>{shoe.name}</Text>
              <Text style={{color:'#FFD166',fontWeight:'900',marginTop:6,textAlign:'center'}}>Hamarosan</Text>
              <Text style={{color:C.muted,marginTop:4,textAlign:'center'}}>Színek és méretek ellenőrzése folyamatban</Text>
            </GlassCard>
          </TouchableOpacity>)}
        </View>
      </View>)}

      {selected&&<Modal visible transparent animationType="slide" onRequestClose={closeProduct}>
        <View style={{flex:1,justifyContent:'center',padding:18,backgroundColor:'rgba(0,0,0,0.75)'}}>
          <View style={{backgroundColor:'#160B2E',borderRadius:24,padding:18,borderWidth:1,borderColor:'#F02BAF',maxHeight:'94%'}}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{width:300,alignSelf:'center'}}>
                <TouchableOpacity onPress={()=>setZoomSrc(shopIcons[selected.imageIndex%shopIcons.length])}>
                  <Image source={shopIcons[selected.imageIndex%shopIcons.length]} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/>
                </TouchableOpacity>
                <TouchableOpacity onPress={()=>setZoomSrc(shopModels[selected.imageIndex%shopModels.length])}>
                  <Image source={shopModels[selected.imageIndex%shopModels.length]} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/>
                </TouchableOpacity>
                <TouchableOpacity onPress={()=>setZoomSrc(thirdImage(selected))}>
                  <Image source={thirdImage(selected)} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/>
                </TouchableOpacity>
                {selected.categoryId==='stickers'&&<TouchableOpacity onPress={()=>setZoomSrc(shopCarSticker)}>
                  <Image source={shopCarSticker} style={{width:300,height:300,borderRadius:18}} resizeMode="contain"/>
                </TouchableOpacity>}
              </ScrollView>
              <Text style={{color:C.muted,textAlign:'center',marginTop:8}}>Lapozz oldalra · Koppints a kép nagyításához</Text>
              <Text style={{color:'white',fontSize:22,fontWeight:'900',marginTop:14}}>{selected.name}</Text>
              <Text style={{color:'#F6C453',fontWeight:'900',marginTop:6}}>{formatPriceRange(selected)}</Text>
              {selected.priceMinCents!==selected.priceMaxCents&&<Text style={{color:C.muted,marginTop:6}}>A pontos ár a választott változattól függ.</Text>}
              <Text style={{color:C.muted,marginTop:10}}>Alapszín</Text>
              <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8}}>
                {selected.colorOptions.map((color:any)=><TouchableOpacity key={color.id} disabled={!color.confirmed} onPress={()=>setColorId(color.id)} style={{paddingHorizontal:14,paddingVertical:8,borderRadius:20,backgroundColor:colorId===color.id?'#F02BAF':'#241443',opacity:color.confirmed?1:0.65}}>
                  <Text style={{color:'white',fontWeight:'900'}}>{color.label}</Text>
                </TouchableOpacity>)}
              </View>
              {selected.categoryId==='stickers'&&<Text style={{color:C.muted,marginTop:8}}>Háttérszín nélkül, csak a szárnyas V logóval.</Text>}
              {selected.colorListPending&&selected.categoryId!=='stickers'&&<Text style={{color:'#FFD166',marginTop:8}}>További alapszínek a Printful-katalógus ellenőrzése után kerülnek ide.</Text>}
              <Text style={{color:C.muted,marginTop:10}}>{selected.variantLabel}</Text>
              <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8}}>
                {selected.variants.map((variant:any)=><TouchableOpacity key={variant.id} onPress={()=>setVariantId(variant.id)} style={{paddingHorizontal:14,paddingVertical:8,borderRadius:20,backgroundColor:variantId===variant.id?'#F02BAF':'#241443'}}>
                  <Text style={{color:'white',fontWeight:'900'}}>{variant.label}</Text>
                </TouchableOpacity>)}
              </View>
              {selected.modelListPending&&<Text style={{color:'#FFD166',marginTop:10}}>A pontos telefonmodellek listája a Printful-katalógus szinkronizálása után kerül ide.</Text>}
              <View style={{flexDirection:'row',alignItems:'center',gap:16,marginTop:16}}>
                <Text style={{color:C.muted}}>Darab</Text>
                <TouchableOpacity accessibilityLabel="Darabszám csökkentése" onPress={()=>setQty(Math.max(1,qty-1))}><Text style={{color:'white',fontSize:24}}>-</Text></TouchableOpacity>
                <Text style={{color:'white',fontWeight:'900'}}>{qty}</Text>
                <TouchableOpacity accessibilityLabel="Darabszám növelése" onPress={()=>setQty(Math.min(99,qty+1))}><Text style={{color:'white',fontSize:24}}>+</Text></TouchableOpacity>
              </View>
              <TouchableOpacity onPress={addSelectedToCart} style={{marginTop:18,backgroundColor:'#F02BAF',borderRadius:16,padding:14,alignItems:'center'}}>
                <Text style={{color:'white',fontWeight:'900'}}>Kosárba</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={closeProduct} style={{marginTop:10,backgroundColor:'#7C3AED',borderRadius:16,padding:14,alignItems:'center'}}>
                <Text style={{color:'white',fontWeight:'900'}}>Bezárás</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
          {zoomSrc&&<TouchableOpacity activeOpacity={1} onPress={()=>setZoomSrc(null)} style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,0.96)',alignItems:'center',justifyContent:'center'}}>
            <Image source={zoomSrc} style={{width:'100%',height:'88%'}} resizeMode="contain"/>
            <Text style={{color:C.muted,marginTop:12}}>Koppints a visszakicsinyítéshez</Text>
          </TouchableOpacity>}
        </View>
      </Modal>}

      <VorqyneDialog
        visible={!!shoeInfo}
        title={shoeInfo?shoeInfo.name:'Cipő'}
        message="Minden cipőtípuson ugyanaz a szárnyas V logó szerepel. Ez a cipőtípus előkészítés alatt van. A Printfulnál ellenőrizzük az elérhetőséget, az alapszíneket, a méreteket és az árat, ezért még nem vásárolható."
        options={[{label:'Értem',icon:'checkmark-circle-outline',onPress:()=>{}}]}
        onClose={()=>setShoeInfo(null)}
      />

      <VorqyneDialog
        visible={checkoutDialog}
        title="A rendelés még nem éles"
        message="A kosarad megmarad. A valódi fizetés és rendelés a Gewerbe-bejelentés, az ELSTER adóügyi regisztráció és a biztonságos szerveroldali Stripe–Printful kapcsolat után nyílik meg."
        options={[{label:'Értem',icon:'checkmark-circle-outline',onPress:()=>{}}]}
        onClose={()=>setCheckoutDialog(false)}
      />
    </ScrollView>
  </SafeAreaView>;
}
