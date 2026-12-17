import React from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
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
  colorGalleryImages,
  formatEuro,
  formatPriceRange,
  removeFromCart,
  sanitizeCart,
  updateCartQuantity,
} from '@/lib/shopCatalog';

const CART_STORAGE_KEY = '@vorqyne/shop-cart-v1';
const FAVORITES_STORAGE_KEY = '@vorqyne/shop-favorites-v1';
const CATEGORY_ICONS: Record<string, string> = {
  clothing: 'shirt-outline',
  shoes: 'footsteps-outline',
  gifts: 'gift-outline',
  stickers: 'layers-outline',
};

type CartItem = {productId: string; variantId: string; colorId: string; quantity: number};
type GalleryImage = {source: any; label: string};

function imageKey(source: any) {
  return source?.uri || String(source);
}

export default function Shop() {
  const [selected, setSelected] = React.useState<any>(null);
  const [selectedCategory, setSelectedCategory] = React.useState('clothing');
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [favorites, setFavorites] = React.useState<string[]>([]);
  const [variantId, setVariantId] = React.useState('');
  const [colorId, setColorId] = React.useState('');
  const [shoeInfo, setShoeInfo] = React.useState<any>(null);
  const [qty, setQty] = React.useState(1);
  const [zoomSrc, setZoomSrc] = React.useState<any>(null);
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = React.useState(false);
  const [showCart, setShowCart] = React.useState(false);
  const [checkoutDialog, setCheckoutDialog] = React.useState(false);
  const scrollRef = React.useRef<ScrollView>(null);
  const sweep = React.useRef(new Animated.Value(0)).current;
  const glow = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const sweepLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, {toValue: 1, duration: 2600, useNativeDriver: true}),
        Animated.timing(sweep, {toValue: 0, duration: 0, useNativeDriver: true}),
        Animated.delay(900),
      ]),
    );
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {toValue: 1, duration: 1800, useNativeDriver: true}),
        Animated.timing(glow, {toValue: 0, duration: 1800, useNativeDriver: true}),
      ]),
    );
    sweepLoop.start();
    glowLoop.start();
    return () => {
      sweepLoop.stop();
      glowLoop.stop();
    };
  }, [glow, sweep]);

  React.useEffect(() => {
    let alive = true;
    Promise.all([
      AsyncStorage.getItem(CART_STORAGE_KEY),
      AsyncStorage.getItem(FAVORITES_STORAGE_KEY),
    ])
      .then(([rawCart, rawFavorites]) => {
        if (!alive) return;
        try {
          setCart(sanitizeCart(rawCart ? JSON.parse(rawCart) : []));
        } catch {
          setCart([]);
        }
        try {
          const parsed = rawFavorites ? JSON.parse(rawFavorites) : [];
          setFavorites(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
        } catch {
          setFavorites([]);
        }
      })
      .catch(() => {
        if (alive) {
          setCart([]);
          setFavorites([]);
        }
      })
      .finally(() => {
        if (alive) setCartLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  React.useEffect(() => {
    if (cartLoaded) {
      AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)).catch(() => {});
      AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites)).catch(() => {});
    }
  }, [cart, cartLoaded, favorites]);

  const lines = cartLineDetails(cart);
  const totalQuantity = cartCount(cart);
  const subtotal = cartSubtotalCents(cart);
  const query = search.trim().toLocaleLowerCase('hu-HU');
  const visibleProducts = SHOP_PRODUCTS.filter((product: any) =>
    query
      ? product.name.toLocaleLowerCase('hu-HU').includes(query)
      : product.categoryId === selectedCategory,
  );
  const visibleShoes = query
    ? SHOP_SHOE_TYPES.filter((shoe: any) => shoe.name.toLocaleLowerCase('hu-HU').includes(query))
    : selectedCategory === 'shoes'
      ? SHOP_SHOE_TYPES
      : [];

  function openProduct(product: any) {
    setSelected(product);
    setVariantId(product.variants[0]?.id || '');
    setColorId(product.colorOptions?.find((color: any) => color.confirmed)?.id || product.colorOptions?.[0]?.id || '');
    setQty(1);
    setZoomSrc(null);
  }

  function closeProduct() {
    setZoomSrc(null);
    setSelected(null);
  }

  function addSelectedToCart() {
    if (!selected || !variantId) return;
    setCart((current) => addToCart(current, selected.id, variantId, qty, colorId));
    closeProduct();
    setShowCart(true);
    scrollRef.current?.scrollTo({y: 0, animated: true});
  }

  function toggleFavorite(id: string) {
    setFavorites((current) =>
      current.includes(id) ? current.filter((favorite) => favorite !== id) : [...current, id],
    );
  }

  function thirdImage(product: any) {
    if (product.categoryId === 'stickers') return shopGiftModels[1];
    if (product.id === 'winged-v-mug') return shopGiftModels[0];
    if (product.id.includes('case')) return shopGiftModels[2];
    return shopModelsFemale[product.imageIndex % shopModelsFemale.length];
  }

  function productGallery(product: any, selectedColorId: string): GalleryImage[] {
    const exactColorImages = colorGalleryImages(product, selectedColorId).map((image: any) => ({
      source: {uri: image.uri},
      label: image.label,
    }));
    const existingImages: GalleryImage[] = [
      {source: shopIcons[product.imageIndex % shopIcons.length], label: 'Termékkép'},
      {source: shopModels[product.imageIndex % shopModels.length], label: 'Személyen'},
      {source: thirdImage(product), label: 'Személyen / kézben'},
    ];
    if (product.categoryId === 'stickers') {
      existingImages.push({source: shopCarSticker, label: 'Autón'});
    }
    const seen = new Set<string>();
    return [...exactColorImages, ...existingImages].filter((image) => {
      const key = imageKey(image.source);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function productCardImage(product: any) {
    const firstVerifiedColor = (product.colorOptions || []).find((color: any) => color.confirmed);
    const exact = firstVerifiedColor
      ? colorGalleryImages(product, firstVerifiedColor.id)[0]
      : null;
    return exact ? {uri: exact.uri} : shopIcons[product.imageIndex % shopIcons.length];
  }

  function colorDots(product: any) {
    const verified = (product.colorOptions || []).filter(
      (color: any) => color.confirmed && color.swatch,
    );
    if (!verified.length) return null;
    return (
      <View style={{flexDirection: 'row', gap: 6, marginTop: 8}}>
        {verified.map((color: any) => (
          <View
            key={color.id}
            accessibilityLabel={color.label}
            style={{
              width: 15,
              height: 15,
              borderRadius: 8,
              backgroundColor: color.swatch === 'transparent' ? '#171717' : color.swatch,
              borderWidth: 1,
              borderColor: color.id === 'transparent' ? '#A855F7' : '#FFFFFF55',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {color.id === 'transparent' && <View style={{width: 8, height: 1, backgroundColor: '#F02BAF', transform: [{rotate: '-35deg'}]}} />}
          </View>
        ))}
      </View>
    );
  }

  function favoriteButton(id: string) {
    const active = favorites.includes(id);
    return (
      <TouchableOpacity
        accessibilityLabel={active ? 'Eltávolítás a kedvencekből' : 'Hozzáadás a kedvencekhez'}
        onPress={(event) => {
          event.stopPropagation();
          toggleFavorite(id);
        }}
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 3,
          width: 34,
          height: 34,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0,0,0,0.48)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.28)',
        }}
      >
        <Ionicons name={active ? 'heart' : 'heart-outline'} size={19} color={active ? '#F02BAF' : 'white'} />
      </TouchableOpacity>
    );
  }

  const sweepX = sweep.interpolate({inputRange: [0, 1], outputRange: [-190, 360]});
  const glowOpacity = glow.interpolate({inputRange: [0, 1], outputRange: [0.22, 0.52]});
  const galleryWidth = Math.min(320, Dimensions.get('window').width - 72);
  const hoodie = SHOP_PRODUCTS.find((product: any) => product.id === 'winged-v-hoodie');

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: '#000000'}}>
      <ScrollView ref={scrollRef} contentContainerStyle={{paddingHorizontal: 16, paddingBottom: 42}}>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8}}>
          <TouchableOpacity
            accessibilityLabel="Vissza"
            onPress={() => router.back()}
            style={{width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#FFFFFF2E', alignItems: 'center', justifyContent: 'center'}}
          >
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={{flexDirection: 'row', gap: 10}}>
            <TouchableOpacity
              accessibilityLabel="Keresés a webshopban"
              onPress={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearch('');
              }}
              style={{width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#FFFFFF2E', alignItems: 'center', justifyContent: 'center'}}
            >
              <Ionicons name="search-outline" size={21} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={`Kosaram, ${totalQuantity} termék`}
              onPress={() => setShowCart(!showCart)}
              style={{width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#FFFFFF2E', alignItems: 'center', justifyContent: 'center'}}
            >
              <Ionicons name="bag-outline" size={21} color="white" />
              {totalQuantity > 0 && (
                <View style={{position: 'absolute', top: -4, right: -4, minWidth: 19, height: 19, borderRadius: 10, backgroundColor: '#F02BAF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4}}>
                  <Text style={{color: 'white', fontSize: 11, fontWeight: '900'}}>{totalQuantity}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {searchOpen && (
          <View style={{marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 18, borderWidth: 1, borderColor: '#A855F766', backgroundColor: '#0D0D12', paddingHorizontal: 14}}>
            <Ionicons name="search-outline" size={19} color="#C8BCD6" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Termék keresése"
              placeholderTextColor="#8E849E"
              style={{flex: 1, color: 'white', paddingVertical: 13, fontWeight: '700'}}
            />
            {!!search && (
              <TouchableOpacity accessibilityLabel="Keresés törlése" onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={20} color="#C8BCD6" />
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={{alignItems: 'center', paddingTop: 4, paddingBottom: 18, overflow: 'hidden'}}>
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 12,
              width: 190,
              height: 105,
              borderRadius: 95,
              backgroundColor: '#7C3AED',
              opacity: glowOpacity,
              transform: [{scaleX: 1.35}],
            }}
          />
          <Image source={productLogo} style={{width: 168, height: 104}} resizeMode="contain" />
          <View style={{width: '100%', alignItems: 'center', overflow: 'hidden', marginTop: -4}}>
            <Text style={{color: 'white', fontSize: 38, lineHeight: 43, fontWeight: '900', letterSpacing: 3}}>VORQYNE</Text>
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 18,
                left: 0,
                width: 130,
                height: 3,
                borderRadius: 2,
                backgroundColor: '#F02BAF',
                opacity: 0.9,
                transform: [{translateX: sweepX}],
              }}
            />
          </View>
          <Text style={{fontSize: 13, fontWeight: '900', letterSpacing: 3, marginTop: 5}}>
            <Text style={{color: '#FF4FC3'}}>YOUR WORLD. </Text>
            <Text style={{color: '#A855F7'}}>YOUR </Text>
            <Text style={{color: '#38BDF8'}}>STAGE.</Text>
          </Text>
          <Text style={{color: '#FFD166', fontWeight: '800', marginTop: 9, textAlign: 'center'}}>
            Előkészített webshop · a rendelés hamarosan nyílik
          </Text>
        </View>

        {showCart && (
          <View style={{marginBottom: 18, backgroundColor: '#0B0B10', borderRadius: 22, padding: 16, borderWidth: 1, borderColor: '#A855F755'}}>
            <Text style={{color: 'white', fontSize: 19, fontWeight: '900', marginBottom: 12}}>Kosaram ({totalQuantity})</Text>
            {lines.length === 0 ? (
              <Text style={{color: '#AFA6C4'}}>A kosarad üres.</Text>
            ) : (
              lines.map((line: any) => (
                <View key={`${line.productId}-${line.variantId}-${line.colorId}`} style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12}}>
                  <Text style={{color: 'white', flex: 1, lineHeight: 20}}>
                    {line.product.name} · {line.color.label} · {line.variant.label} · {line.quantity} db · {formatEuro(line.product.priceMinCents * line.quantity)}
                  </Text>
                  <TouchableOpacity accessibilityLabel="Darabszám csökkentése" onPress={() => setCart((current) => updateCartQuantity(current, line.productId, line.variantId, line.quantity - 1, line.colorId))}>
                    <Text style={{color: 'white', fontSize: 21, marginHorizontal: 6}}>-</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityLabel="Darabszám növelése" onPress={() => setCart((current) => updateCartQuantity(current, line.productId, line.variantId, line.quantity + 1, line.colorId))}>
                    <Text style={{color: 'white', fontSize: 21, marginHorizontal: 6}}>+</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setCart((current) => removeFromCart(current, line.productId, line.variantId, line.colorId))}>
                    <Text style={{color: '#FF5A7A', fontWeight: '900'}}>Törlés</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
            {lines.length > 0 && (
              <>
                <Text style={{color: 'white', fontWeight: '900', marginTop: 6}}>Részösszeg kezdő árakkal: {formatEuro(subtotal)}</Text>
                <Text style={{color: '#AFA6C4', marginTop: 6, lineHeight: 19}}>A pontos változatár és a szállítási költség a rendelés megnyitásakor, fizetés előtt kerül kiszámításra.</Text>
                <TouchableOpacity onPress={() => setCheckoutDialog(true)} style={{marginTop: 13, borderRadius: 15, overflow: 'hidden'}}>
                  <LinearGradient colors={['#F02BAF', '#7C3AED', '#2563EB']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{padding: 13, alignItems: 'center'}}>
                    <Text style={{color: 'white', fontWeight: '900'}}>Rendelés leadása</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setCart([])} style={{marginTop: 11}}>
                  <Text style={{color: '#FF5A7A', fontWeight: '900'}}>Kosár ürítése</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 9, paddingRight: 4, paddingBottom: 4}}>
          {SHOP_CATEGORIES.map((category: any) => {
            const active = !query && selectedCategory === category.id;
            const chip = (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16, paddingVertical: 11}}>
                <Ionicons name={CATEGORY_ICONS[category.id] as any} size={18} color="white" />
                <Text style={{color: 'white', fontWeight: '900'}}>{category.name}</Text>
              </View>
            );
            return (
              <TouchableOpacity
                key={category.id}
                accessibilityLabel={`${category.name} kategória`}
                onPress={() => {
                  setSelectedCategory(category.id);
                  setSearch('');
                  setSearchOpen(false);
                }}
                style={{borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: active ? 'transparent' : '#FFFFFF2E', backgroundColor: '#0D0D12'}}
              >
                {active ? (
                  <LinearGradient colors={['#F02BAF', '#7C3AED', '#2563EB']} start={{x: 0, y: 0}} end={{x: 1, y: 0}}>{chip}</LinearGradient>
                ) : chip}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {!!query && (
          <Text style={{color: '#C8BCD6', fontWeight: '800', marginTop: 14}}>Keresési találatok: {visibleProducts.length + visibleShoes.length}</Text>
        )}
        {!visibleProducts.length && !visibleShoes.length && (
          <Text style={{color: '#AFA6C4', textAlign: 'center', marginTop: 28}}>Nincs találat erre a keresésre.</Text>
        )}

        <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 14}}>
          {visibleProducts.map((product: any) => (
            <TouchableOpacity key={product.id} onPress={() => openProduct(product)} style={{width: '48.6%', marginBottom: 13}}>
              <View style={{backgroundColor: '#08080C', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFF24'}}>
                <View>
                  <LinearGradient colors={['#151018', '#050507', '#07101F']} style={{height: 168, alignItems: 'center', justifyContent: 'center'}}>
                    <Image source={productCardImage(product)} style={{width: '100%', height: '100%'}} resizeMode="contain" />
                  </LinearGradient>
                  {favoriteButton(product.id)}
                </View>
                <View style={{padding: 12, minHeight: 92}}>
                  <Text style={{color: 'white', fontWeight: '900', fontSize: 15}}>{product.name}</Text>
                  <Text style={{color: 'white', fontWeight: '800', marginTop: 5}}>{formatPriceRange(product)}</Text>
                  {colorDots(product)}
                </View>
              </View>
            </TouchableOpacity>
          ))}

          {visibleShoes.map((shoe: any) => (
            <TouchableOpacity key={shoe.id} onPress={() => setShoeInfo(shoe)} style={{width: '48.6%', marginBottom: 13}}>
              <View style={{backgroundColor: '#08080C', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFF24'}}>
                <View>
                  <LinearGradient colors={['#151018', '#050507', '#07101F']} style={{height: 168, alignItems: 'center', justifyContent: 'center'}}>
                    <Image source={shopIcons[shoe.imageIndex % shopIcons.length]} style={{position: 'absolute', width: '100%', height: '100%'}} resizeMode="contain" />
                    <View style={{backgroundColor: 'rgba(5,2,16,0.58)', borderRadius: 22, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: 'rgba(240,43,175,0.55)'}}>
                      <Image source={productLogo} style={{width:76,height:56}} resizeMode="contain" />
                    </View>
                  </LinearGradient>
                  {favoriteButton(shoe.id)}
                </View>
                <View style={{padding: 12, minHeight: 92}}>
                  <Text style={{color: 'white', fontWeight: '900', fontSize: 15}}>{shoe.name}</Text>
                  <Text style={{color: '#FFD166', fontWeight: '900', marginTop: 5}}>Hamarosan</Text>
                  <Text style={{color: '#AFA6C4', marginTop: 4, fontSize: 12, lineHeight: 16}}>Színek és méretek ellenőrzése folyamatban</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{marginTop: 8, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#A855F766', backgroundColor: '#050507'}}>
          <View style={{flexDirection: 'row', height: 205}}>
            <View style={{width: '43%', padding: 18, justifyContent: 'center'}}>
              <Image source={productLogo} style={{width: 92, height: 58}} resizeMode="contain" />
              <Text style={{color: 'white', fontSize: 23, fontWeight: '900', letterSpacing: 1}}>VORQYNE</Text>
              <Text style={{color: '#E9D5FF', fontSize: 11, fontWeight: '900', letterSpacing: 1.5, lineHeight: 16, marginTop: 5}}>YOUR WORLD.{'\n'}YOUR STAGE.</Text>
              <TouchableOpacity
                onPress={() => hoodie && openProduct(hoodie)}
                style={{marginTop: 14, borderRadius: 16, overflow: 'hidden', alignSelf: 'flex-start'}}
              >
                <LinearGradient colors={['#F02BAF', '#7C3AED', '#2563EB']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{paddingHorizontal: 15, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 7}}>
                  <Text style={{color: 'white', fontWeight: '900'}}>Fedezd fel</Text>
                  <Ionicons name="arrow-forward" size={16} color="white" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
            <View style={{width: '57%', flexDirection: 'row'}}>
              <Image source={shopModels[2 % shopModels.length]} style={{width: '50%', height: '100%'}} resizeMode="contain" />
              <Image source={shopGiftModels[0]} style={{width: '50%', height: '100%'}} resizeMode="contain" />
            </View>
          </View>
        </View>

        {selected && (
          <Modal visible transparent animationType="slide" onRequestClose={closeProduct}>
            <View style={{flex: 1, justifyContent: 'center', padding: 16, backgroundColor: 'rgba(0,0,0,0.82)'}}>
              <View style={{backgroundColor: '#050507', borderRadius: 26, padding: 18, borderWidth: 1, borderColor: '#A855F766', maxHeight: '96%'}}>
                <ScrollView showsVerticalScrollIndicator={false}>
                  <ScrollView
                    key={`${selected.id}-${colorId}`}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    style={{width: galleryWidth, alignSelf: 'center'}}
                  >
                    {productGallery(selected, colorId).map((image) => (
                      <TouchableOpacity key={imageKey(image.source)} onPress={() => setZoomSrc(image.source)} style={{width: galleryWidth}}>
                        <LinearGradient colors={['#151018', '#050507', '#07101F']} style={{borderRadius: 20, overflow: 'hidden'}}>
                          <Image source={image.source} style={{width: galleryWidth, height: galleryWidth}} resizeMode="contain" />
                          <View style={{position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(0,0,0,0.62)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: '#FFFFFF2E'}}>
                            <Text style={{color: 'white', fontSize: 11, fontWeight: '900'}}>{image.label}</Text>
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <Text style={{color: '#AFA6C4', textAlign: 'center', marginTop: 9}}>Lapozz oldalra · Koppints a kép nagyításához</Text>
                  <Text style={{color: 'white', fontSize: 23, fontWeight: '900', marginTop: 15}}>{selected.name}</Text>
                  <Text style={{color: 'white', fontSize: 17, fontWeight: '900', marginTop: 6}}>{formatPriceRange(selected)}</Text>
                  {selected.priceMinCents !== selected.priceMaxCents && (
                    <Text style={{color: '#AFA6C4', marginTop: 6}}>A pontos ár a választott változattól függ.</Text>
                  )}

                  <Text style={{color: '#C8BCD6', fontWeight: '800', marginTop: 16}}>Alapszín</Text>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8}}>
                    {selected.colorOptions.map((color: any) => (
                      <TouchableOpacity
                        key={color.id}
                        disabled={!color.confirmed}
                        onPress={() => setColorId(color.id)}
                        style={{paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, overflow: 'hidden', backgroundColor: '#17171F', opacity: color.confirmed ? 1 : 0.62, borderWidth: 1, borderColor: colorId === color.id ? '#F02BAF' : '#FFFFFF24'}}
                      >
                        {colorId === color.id ? (
                          <LinearGradient colors={['#F02BAF', '#7C3AED', '#2563EB']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}} />
                        ) : null}
                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 7}}>
                          {!!color.swatch && (
                            <View style={{width: 14, height: 14, borderRadius: 7, backgroundColor: color.swatch === 'transparent' ? '#171717' : color.swatch, borderWidth: 1, borderColor: '#FFFFFF66'}} />
                          )}
                          <Text style={{color: 'white', fontWeight: '900'}}>{color.label}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {selected.categoryId === 'stickers' && (
                    <Text style={{color: '#C8BCD6', marginTop: 9}}>Háttérszín nélkül, csak a szárnyas V logóval.</Text>
                  )}
                  {selected.colorListPending && selected.categoryId !== 'stickers' && (
                    <Text style={{color: '#FFD166', marginTop: 9, lineHeight: 19}}>További alapszínek, Printful mockup és 3D képek a katalógus ellenőrzése után kerülnek ide.</Text>
                  )}

                  <Text style={{color: '#C8BCD6', fontWeight: '800', marginTop: 16}}>{selected.variantLabel}</Text>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8}}>
                    {selected.variants.map((variant: any) => (
                      <TouchableOpacity
                        key={variant.id}
                        onPress={() => setVariantId(variant.id)}
                        style={{paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, overflow: 'hidden', backgroundColor: '#17171F', borderWidth: 1, borderColor: variantId === variant.id ? '#F02BAF' : '#FFFFFF24'}}
                      >
                        {variantId === variant.id ? (
                          <LinearGradient colors={['#F02BAF', '#7C3AED', '#2563EB']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}} />
                        ) : null}
                        <Text style={{color: 'white', fontWeight: '900'}}>{variant.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {selected.modelListPending && (
                    <Text style={{color: '#FFD166', marginTop: 10, lineHeight: 19}}>A pontos telefonmodellek listája a Printful-katalógus szinkronizálása után kerül ide.</Text>
                  )}

                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 17}}>
                    <Text style={{color: '#C8BCD6', fontWeight: '800'}}>Darab</Text>
                    <TouchableOpacity accessibilityLabel="Darabszám csökkentése" onPress={() => setQty(Math.max(1, qty - 1))}>
                      <Text style={{color: 'white', fontSize: 25}}>-</Text>
                    </TouchableOpacity>
                    <Text style={{color: 'white', fontWeight: '900'}}>{qty}</Text>
                    <TouchableOpacity accessibilityLabel="Darabszám növelése" onPress={() => setQty(Math.min(99, qty + 1))}>
                      <Text style={{color: 'white', fontSize: 25}}>+</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity onPress={addSelectedToCart} style={{marginTop: 18, borderRadius: 16, overflow: 'hidden'}}>
                    <LinearGradient colors={['#F02BAF', '#7C3AED', '#2563EB']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{padding: 14, alignItems: 'center'}}>
                      <Text style={{color: 'white', fontWeight: '900'}}>Kosárba</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={closeProduct} style={{marginTop: 10, backgroundColor: '#17171F', borderRadius: 16, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#FFFFFF24'}}>
                    <Text style={{color: 'white', fontWeight: '900'}}>Bezárás</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
              {zoomSrc && (
                <TouchableOpacity
                  activeOpacity={1}
                  onPress={() => setZoomSrc(null)}
                  style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.97)', alignItems: 'center', justifyContent: 'center'}}
                >
                  <Image source={zoomSrc} style={{width: '100%', height: '88%'}} resizeMode="contain" />
                  <Text style={{color: '#C8BCD6', marginTop: 12}}>Koppints a visszakicsinyítéshez</Text>
                </TouchableOpacity>
              )}
            </View>
          </Modal>
        )}

        <VorqyneDialog
          visible={!!shoeInfo}
          title={shoeInfo ? shoeInfo.name : 'Cipő'}
          message="Minden cipőtípuson ugyanaz a szárnyas V logó szerepel. Ez a cipőtípus előkészítés alatt van. A Printfulnál ellenőrizzük az elérhetőséget, az alapszíneket, a méreteket és az árat, ezért még nem vásárolható."
          options={[{label: 'Értem', icon: 'checkmark-circle-outline', onPress: () => {}}]}
          onClose={() => setShoeInfo(null)}
        />

        <VorqyneDialog
          visible={checkoutDialog}
          title="A rendelés még nem éles"
          message="A kosarad megmarad. A valódi fizetés és rendelés a Gewerbe-bejelentés, az ELSTER adóügyi regisztráció és a biztonságos szerveroldali Stripe–Printful kapcsolat után nyílik meg."
          options={[{label: 'Értem', icon: 'checkmark-circle-outline', onPress: () => {}}]}
          onClose={() => setCheckoutDialog(false)}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
