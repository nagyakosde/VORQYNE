import {useTr} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import {C} from '@/lib/theme';
import React from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {LinearGradient} from 'expo-linear-gradient';
import {router} from 'expo-router';
import VorqyneDialog from '@/components/VorqyneDialog';
import {KeyboardSafeView} from '@/components/KeyboardSafeView';
import {PullRefreshScrollView, usePullRefresh} from '@/components/PullRefresh';
import {productLogo} from '@/components/ProductLogo';
import {shopCarSticker} from '@/components/ShopCarSticker';
import {shopCoupleBanner} from '@/components/ShopCoupleBanner';
import {shopEmbroideredBanner} from '@/components/ShopEmbroideredBanner';
import {shopCapBack} from '@/components/ShopCapBack';
const shopNewCategoryImages = require('@/components/ShopNewCategories');
import {
  SHOP_CATEGORIES,
  SHOP_PRODUCTS,
  addToCart,
  cartCount,
  cartLineDetails,
  cartSubtotalCents,
  colorGalleryImages,
  expandedCatalogEntries,
  firstAvailableVariant,
  formatEuro,
  formatPriceRange,
  isVariantAvailable,
  removeFromCart,
  sanitizeCart,
  updateCartQuantity,
  variantPriceCents,
} from '@/lib/shopCatalog';
import {SHOP_HELP_SECTIONS} from '@/lib/shopHelp';

const CART_STORAGE_KEY = '@vorqyne/shop-cart-v1';
const FAVORITES_STORAGE_KEY = '@vorqyne/shop-favorites-v1';
const CATEGORY_ICONS: Record<string, string> = {
  clothing: 'shirt-outline',
  embroidered: 'sparkles-outline',
  shoes: 'footsteps-outline',
  gifts: 'gift-outline',
  stickers: 'layers-outline',
  bags: 'bag-handle-outline',
  summer: 'sunny-outline',
  kids: 'happy-outline',
};

type CartItem = {productId: string; variantId: string; colorId: string; quantity: number};
type GalleryImage = {source: any; label: string};

function imageKey(source: any) {
  return source?.uri || String(source);
}

export default function Shop() { const tr=useTr();
 useAppTheme();
  const [selected, setSelected] = React.useState<any>(null);
  const [selectedCategory, setSelectedCategory] = React.useState('clothing');
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [favorites, setFavorites] = React.useState<string[]>([]);
  const [variantId, setVariantId] = React.useState('');
  const [colorId, setColorId] = React.useState('');
  const [qty, setQty] = React.useState(1);
  const [zoomSrc, setZoomSrc] = React.useState<any>(null);
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = React.useState(false);
  const [showCart, setShowCart] = React.useState(false);
  const [showHelp, setShowHelp] = React.useState(false);
  const [openHelpId, setOpenHelpId] = React.useState<string | null>('status');
  const [checkoutDialog, setCheckoutDialog] = React.useState(false);
  const [galleryPage, setGalleryPage] = React.useState(0);
  const [expandedCategory, setExpandedCategory] = React.useState<string | null>(null);
  const scrollRef = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const categoriesY = React.useRef(0);
  const glow = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {toValue: 1, duration: 1800, useNativeDriver: true}),
        Animated.timing(glow, {toValue: 0, duration: 1800, useNativeDriver: true}),
      ]),
    );
    glowLoop.start();
    return () => {
      glowLoop.stop();
    };
  }, [glow]);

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

  // Lehúzós frissítés a boltban is: kosár/kedvencek újraolvasása, az OTA
  // ellenőrzést a usePullRefresh végzi (így új termékképek is megérkeznek
  // app-újraindítás nélkül).
  const reloadShop = React.useCallback(async () => {
    const [rawCart, rawFavorites] = await Promise.all([
      AsyncStorage.getItem(CART_STORAGE_KEY),
      AsyncStorage.getItem(FAVORITES_STORAGE_KEY),
    ]);
    try {
      setCart(sanitizeCart(rawCart ? JSON.parse(rawCart) : []));
    } catch {
      setCart([]);
    }
    try {
      const parsed = rawFavorites ? JSON.parse(rawFavorites) : [];
      setFavorites(Array.isArray(parsed) ? parsed.filter((id: any) => typeof id === 'string') : []);
    } catch {
      setFavorites([]);
    }
  }, []);
  const {refreshing, onRefresh} = usePullRefresh(reloadShop);

  const lines = cartLineDetails(cart);
  const totalQuantity = cartCount(cart);
  const subtotal = cartSubtotalCents(cart);
  const normalizeSearch = (value: string) => value.toLocaleLowerCase('hu-HU').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const query = normalizeSearch(search.trim());
  const visibleProducts = SHOP_PRODUCTS.filter((product: any) =>
    query
      ? normalizeSearch(`${product.name} ${product.englishName || ''} ${SHOP_CATEGORIES.find((category: any) => category.id === product.categoryId)?.name || ''}`).includes(query)
      : product.categoryId === selectedCategory,
  );

  const expanded = !query && expandedCategory === selectedCategory;
  const visibleEntries = expanded
    ? expandedCatalogEntries(selectedCategory)
    : visibleProducts.map((product: any) => ({
        id: product.id,
        product,
        colorId: '',
        variantId: '',
        title: product.name,
        subtitle: '',
        priceMinCents: product.priceMinCents,
        priceMaxCents: product.priceMaxCents,
      }));

  function openProduct(product: any, preselectedColorId = '', preselectedVariantId = '') {
    const firstColor = product.colorOptions?.find((color: any) => color.id === preselectedColorId && color.confirmed)
      || product.colorOptions?.find((color: any) => color.confirmed)
      || product.colorOptions?.[0];
    setSelected(product);
    setColorId(firstColor?.id || '');
    setVariantId(
      preselectedVariantId && isVariantAvailable(product, firstColor?.id || '', preselectedVariantId)
        ? preselectedVariantId
        : firstAvailableVariant(product, firstColor?.id || '')?.id || product.variants[0]?.id || '',
    );
    setQty(1);
    setGalleryPage(0);
    setZoomSrc(null);
  }

  function chooseColor(nextColorId: string) {
    setGalleryPage(0);
    setColorId(nextColorId);
    if (selected && !isVariantAvailable(selected, nextColorId, variantId)) {
      setVariantId(firstAvailableVariant(selected, nextColorId)?.id || '');
    }
  }

  function closeProduct() {
    setZoomSrc(null);
    setSelected(null);
  }

  function addSelectedToCart() {
    if (!selected || selected.modelListPending || !variantId || !isVariantAvailable(selected, colorId, variantId)) return;
    setCart((current) => addToCart(current, selected.id, variantId, qty, colorId));
    closeProduct();
    setShowCart(true);
    scrollRef.current?.scrollTo({y: 0, animated: true});
  }

  function discoverShop() {
    // Fedezd fel opens the bigger catalogue inside the current category:
    // colour/type variants become their own cards. It never jumps to
    // another category and never opens a single product.
    setSearch('');
    setSearchOpen(false);
    setShowCart(false);
    closeProduct();
    setExpandedCategory((current) => (current === selectedCategory ? null : selectedCategory));
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({y: Math.max(0, categoriesY.current - 8), animated: true});
    });
  }

  function toggleFavorite(id: string) {
    setFavorites((current) =>
      current.includes(id) ? current.filter((favorite) => favorite !== id) : [...current, id],
    );
  }

  function productGallery(product: any, selectedColorId: string): GalleryImage[] {
    const exactColorImages = colorGalleryImages(product, selectedColorId).map((image: any) => ({
      source: {uri: image.uri},
      label: image.label,
    }));
    // Gallery guard: only this product in the selected colour may appear.
    // Never fill paging with other products from the same category.
    const ownProductImages: GalleryImage[] = [];
    if (product.id === 'winged-v-cap') {
      ownProductImages.push({source: shopCapBack, label: 'Hátulnézet · állítható pánt fémcsattal'});
    }
    if (product.id === 'winged-v-sticker-transparent') {
      ownProductImages.unshift({source: shopCarSticker, label: 'Autón'});
    }
    const seen = new Set<string>();
    return [...exactColorImages, ...ownProductImages].filter((image) => {
      const key = imageKey(image.source);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 6);
  }

  function productCardImage(product: any, requestedColorId = '') {
    const preferredColorIds: Record<string, string> = {
      'winged-v-t-shirt': 'black',
      'winged-v-hoodie': 'white',
      'winged-v-cap': 'black',
      'winged-v-mug': 'white',
      'winged-v-athletic-shoes': 'white',
      'winged-v-high-top-shoes': 'white',
      'winged-v-slip-on-shoes': 'white',
      'winged-v-lace-up-shoes': 'white',
    };
    const colors = (product.colorOptions || []).filter((color: any) => color.confirmed);
    const cardColor = colors.find((color: any) => color.id === requestedColorId) || colors.find((color: any) => color.id === preferredColorIds[product.id]) || colors[0];
    const exact = cardColor ? colorGalleryImages(product, cardColor.id)[0] : null;
    if (exact) return {uri: exact.uri};
    // Only the sticker uses the car illustration. Never borrow another
    // product's image as a fallback for a missing product image.
    return product.id === 'winged-v-sticker-transparent' ? shopCarSticker : productLogo;
  }

  function categoryChipImage(categoryId: string) {
    const representative: Record<string, [string, string]> = {
      clothing: ['winged-v-t-shirt', 'black'],
      embroidered: ['winged-v-embroidered-hoodie', 'black'],
      shoes: ['winged-v-athletic-shoes', 'white'],
      gifts: ['winged-v-mug', 'white'],
      stickers: ['winged-v-sticker-transparent', 'transparent'],
      bags: ['winged-v-backpack', 'white'],
      summer: ['winged-v-beach-towel', 'white'],
      kids: ['vorqi-kids-t-shirt', 'white'],
    };
    const [productId, colorId] = representative[categoryId] || representative.clothing;
    return productCardImage(SHOP_PRODUCTS.find((product: any) => product.id === productId), colorId);
  }

  function colorDots(product: any) {
    const verified = (product.colorOptions || []).filter(
      (color: any) => color.confirmed && color.swatch,
    );
    if (!verified.length) return null;
    return (
      <View style={{flexDirection: 'row', gap: 5, marginTop: 6}}>
        {verified.map((color: any) => (
          <View
            key={color.id}
            accessibilityLabel={color.label}
            style={{
              width: 13,
              height: 13,
              borderRadius: 7,
              backgroundColor: color.swatch === 'transparent' ? '#171717' : color.swatch,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {color.id === 'transparent' && <View style={{width: 8, height: 1, backgroundColor: '#F59E0B', transform: [{rotate: '-35deg'}]}} />}
          </View>
        ))}
      </View>
    );
  }

  function favoriteButton(id: string) {
    const active = favorites.includes(id);
    return (
      <TouchableOpacity
        accessibilityLabel={active ? tr("Eltávolítás a kedvencekből") : tr("Hozzáadás a kedvencekhez")}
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
          backgroundColor: 'rgba(8,14,20,0.72)',
          shadowColor: '#F59E0B', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: {width: 0, height: 3}, elevation: 6,
        }}
      >
        <Ionicons name={active ? 'heart' : 'heart-outline'} size={19} color={active ? '#F59E0B' : 'white'} />
      </TouchableOpacity>
    );
  }

  const glowOpacity = glow.interpolate({inputRange: [0, 1], outputRange: [0.82, 1]});
  const galleryWidth = Math.min(320, Dimensions.get('window').width - 72);

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: C.bg}}>
      <KeyboardSafeView><PullRefreshScrollView ref={scrollRef} refreshing={refreshing} onRefresh={onRefresh} style={{flex: 1}} contentContainerStyle={{paddingHorizontal: 10, paddingBottom: 34}} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: (Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0) + 18, paddingHorizontal: 2}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <TouchableOpacity
            accessibilityLabel="Vissza"
            onPress={() => router.back()}
            style={{width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,28,38,0.92)', shadowColor: '#000000', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: {width: 0, height: 3}, elevation: 6}}
          >
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={tr("Keresés a webshopban")}
              onPress={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearch('');
              }}
              style={{width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,28,38,0.92)', shadowColor: '#000000', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: {width: 0, height: 3}, elevation: 6}}
            >
              <Ionicons name="search-outline" size={21} color="white" />
            </TouchableOpacity>
          </View>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <TouchableOpacity
              accessibilityLabel={tr("Webshop súgó és információk")}
              onPress={() => setShowHelp(!showHelp)}
              style={{height: 42, borderRadius: 21, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: showHelp ? 'rgba(34,211,238,0.22)' : 'rgba(16,28,38,0.92)', shadowColor: '#000000', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: {width: 0, height: 3}, elevation: 6}}
            >
              <Ionicons name="information-circle-outline" size={20} color="#22D3EE" />
              <Text style={{color: 'white', fontWeight: '900', fontSize: 13}}>{tr("Súgó / Infó")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
              accessibilityLabel={`Kosaram, ${totalQuantity} termék`}
              onPress={() => setShowCart(!showCart)}
              style={{width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,28,38,0.92)', shadowColor: '#000000', shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: {width: 0, height: 3}, elevation: 6}}
            >
              <Ionicons name="bag-outline" size={21} color="white" />
              {totalQuantity > 0 && (
                <View style={{position: 'absolute', top: -4, right: -4, minWidth: 19, height: 19, borderRadius: 10, backgroundColor: '#F59E0B', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4}}>
                  <Text style={{color: 'white', fontSize: 11, fontWeight: '900'}}>{totalQuantity}</Text>
                </View>
              )}
          </TouchableOpacity>
          </View>
        </View>

        {searchOpen && (
          <View style={{marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 18, backgroundColor: C.panel, paddingHorizontal: 14, shadowColor: '#000000', shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: {width: 0, height: 4}, elevation: 6}}>
            <Ionicons name="search-outline" size={19} color="#C8BCD6" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={tr("Termék keresése")}
              placeholderTextColor="#8E849E"
              style={{flex: 1, color:C.white, paddingVertical: 13, fontWeight: '700'}}
            />
            {!!search && (
              <TouchableOpacity accessibilityLabel={tr("Keresés törlése")} onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={20} color="#C8BCD6" />
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={{alignItems: 'center', paddingTop: 2, paddingBottom: 14, backgroundColor: C.bg}}>
          <Image source={productLogo} style={{width: 116, height: 72}} resizeMode="contain" />
          <Text style={{color:C.white, fontSize: 33, lineHeight: 38, fontWeight: '900', letterSpacing: 3, marginTop: -2, textShadowColor: 'rgba(56,121,178,0.75)', textShadowOffset: {width: 0, height: 2}, textShadowRadius: 9}}>VORQYNE</Text>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4}}>
            <LinearGradient pointerEvents="none" colors={['transparent', '#F59E0B']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{width: 52, height: 1}} />
            <Animated.Text style={{fontSize: 10, fontWeight: '900', letterSpacing: 2.4, opacity: glowOpacity}}>
              <Text style={{color: '#F59E0B'}}>YOUR WORLD. </Text>
              <Text style={{color: '#C9A24B'}}>YOUR </Text>
              <Text style={{color: '#38BDF8'}}>STAGE.</Text>
            </Animated.Text>
            <LinearGradient pointerEvents="none" colors={['#B98A3E', 'transparent']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{width: 52, height: 1}} />
          </View>
        </View>

        {showHelp && (
          <View style={{marginBottom: 18, backgroundColor: C.panel, borderRadius: 24, padding: 16, shadowColor: '#000000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: {width: 0, height: 6}, elevation: 8}}>
            <Text style={{color:C.white, fontSize: 19, fontWeight: '900', marginBottom: 4}}>{tr("Webshop Súgó / Infó")}</Text>
            <Text style={{color:C.muted, lineHeight: 19, marginBottom: 12}}>{tr("Szállítás, gyártás, hibás termék és visszaküldés — a rendelés menete, röviden.")}</Text>
            {SHOP_HELP_SECTIONS.map((section) => {
              const open = openHelpId === section.id;
              return (
                <View key={section.id} style={{marginBottom: 10, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, overflow: 'hidden'}}>
                  <TouchableOpacity
                    accessibilityLabel={section.title}
                    accessibilityState={{expanded: open}}
                    onPress={() => setOpenHelpId(open ? null : section.id)}
                    style={{flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13}}
                  >
                    <Ionicons name={section.icon as any} size={20} color="#22D3EE" />
                    <Text style={{color:C.white, fontWeight: '900', flex: 1, lineHeight: 20}}>{section.title}</Text>
                    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#EC4899" />
                  </TouchableOpacity>
                  {open && <Text style={{color:C.muted, lineHeight: 21, paddingHorizontal: 13, paddingBottom: 13}}>{section.body}</Text>}
                </View>
              );
            })}
          </View>
        )}

        {showCart && (
          <View style={{marginBottom: 18, backgroundColor: C.panel, borderRadius: 24, padding: 16, shadowColor: '#000000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: {width: 0, height: 6}, elevation: 8}}>
            <Text style={{color:C.white, fontSize: 19, fontWeight: '900', marginBottom: 12}}>Kosaram ({totalQuantity})</Text>
            {lines.length === 0 ? (
              <Text style={{color:C.muted}}>{tr("A kosarad üres.")}</Text>
            ) : (
              lines.map((line: any) => (
                <View key={`${line.productId}-${line.variantId}-${line.colorId}`} style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 8}}>
                  <Image source={productCardImage(line.product, line.colorId)} style={{width: 46, height: 46, borderRadius: 12, marginRight: 10}} resizeMode="cover" />
                  <Text style={{color:C.white, flex: 1, lineHeight: 20}}>
                    {line.product.name} · {line.color.label} · {line.variant.displayLabel || line.variant.label} · {line.quantity} db · {formatEuro(line.priceCents * line.quantity)}
                  </Text>
                  <TouchableOpacity accessibilityLabel={tr("Darabszám csökkentése")} onPress={() => setCart((current) => updateCartQuantity(current, line.productId, line.variantId, line.quantity - 1, line.colorId))}>
                    <Text style={{color:C.white, fontSize: 21, marginHorizontal: 6}}>-</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityLabel={tr("Darabszám növelése")} onPress={() => setCart((current) => updateCartQuantity(current, line.productId, line.variantId, line.quantity + 1, line.colorId))}>
                    <Text style={{color:C.white, fontSize: 21, marginHorizontal: 6}}>+</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setCart((current) => removeFromCart(current, line.productId, line.variantId, line.colorId))}>
                    <Text style={{color: '#FF5A7A', fontWeight: '900'}}>{tr("Törlés")}</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
            {lines.length > 0 && (
              <>
                <Text style={{color:C.white, fontWeight: '900', marginTop: 6}}>Részösszeg rögzített katalógusárakkal: {formatEuro(subtotal)}</Text>
                <Text style={{color:C.muted, marginTop: 6, lineHeight: 19}}>Az árak rögzített katalógusárak, nem élő gyártói árak. A végleges ár, ÁFA és szállítási költség rendelés előtt, fizetés előtt kerül megerősítésre.</Text>
                <TouchableOpacity onPress={() => setCheckoutDialog(true)} style={{marginTop: 13, borderRadius: 15, overflow: 'hidden'}}>
                  <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{padding: 13, alignItems: 'center'}}>
                    <Text style={{color:C.white, fontWeight: '900'}}>{tr("Rendelés leadása")}</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setCart([])} style={{marginTop: 11}}>
                  <Text style={{color: '#FF5A7A', fontWeight: '900'}}>{tr("Kosár ürítése")}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} onLayout={(event) => { categoriesY.current = event.nativeEvent.layout.y; }} contentContainerStyle={{gap: 7, paddingRight: 2, paddingBottom: 2}}>
          {SHOP_CATEGORIES.map((category: any) => {
            const active = !query && selectedCategory === category.id;
            const chip = (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10}}>
                <Ionicons name={CATEGORY_ICONS[category.id] as any} size={18} color="white" />
                <Text style={{color:C.white, fontWeight: '900'}}>{category.name}</Text>
              </View>
            );
            return (
              <TouchableOpacity
                key={category.id}
                accessibilityLabel={`${category.name} kategória`}
                onPress={() => {
                  setSelectedCategory(category.id);
                  setExpandedCategory(null);
                  setSearch('');
                  setSearchOpen(false);
                }}
                style={{borderRadius: 16, overflow: 'hidden', backgroundColor: C.panel, shadowColor: active ? '#F59E0B' : '#000000', shadowOpacity: active ? 0.65 : 0.4, shadowRadius: 10, shadowOffset: {width: 0, height: 4}, elevation: 6}}
              >
                {active ? (
                  <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x: 0, y: 0}} end={{x: 1, y: 0}}>{chip}</LinearGradient>
                ) : (
                  <View>
                    <Image source={categoryChipImage(category.id)} style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', opacity: 0.55}} resizeMode="cover" />
                    <LinearGradient colors={['rgba(14,25,34,0.55)', 'rgba(0,0,0,0.88)']} start={{x: 0, y: 0}} end={{x: 1, y: 0}}>{chip}</LinearGradient>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {!!query && (
          <Text style={{color:C.muted, fontWeight: '800', marginTop: 14}}>Keresési találatok: {visibleProducts.length}</Text>
        )}
        {!query && (
          <Text style={{color:C.muted, fontWeight: '800', marginTop: 14}}>
            {SHOP_CATEGORIES.find((category: any) => category.id === selectedCategory)?.name} · {expanded ? `${visibleEntries.length} változat a nagyobb katalógusban` : `${visibleProducts.length} termék`}
          </Text>
        )}
        {!query && (
          <TouchableOpacity accessibilityLabel={expanded ? tr("Kisebb katalógus mutatása") : tr("Fedezd fel a nagyobb katalógust ebben a kategóriában")} onPress={discoverShop} style={{marginTop: 10, borderRadius: 16, overflow: 'hidden', alignSelf: 'flex-start'}}>
            <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{paddingHorizontal: 15, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 7}}>
              <Text style={{color:C.white, fontWeight: '900'}}>{expanded ? tr("Kisebb katalógus") : tr("Fedezd fel a nagyobb katalógust")}</Text>
              <Ionicons name={expanded ? 'chevron-up' : 'arrow-forward'} size={16} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        )}
        {!visibleProducts.length && (
          <Text style={{color:C.muted, textAlign: 'center', marginTop: 28}}>{tr("Nincs találat erre a keresésre.")}</Text>
        )}

        <View style={{flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10}}>
          {visibleEntries.map((entry: any) => { const product = entry.product; return (
            <TouchableOpacity key={entry.id} onPress={() => openProduct(product, entry.colorId, entry.variantId)} style={{width: '48.8%', marginBottom: 9}}>
              <View style={{height: 224, backgroundColor: '#050507', borderRadius: 20, overflow: 'hidden', shadowColor: '#000000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: {width: 0, height: 6}, elevation: 8}}>
                <Image source={productCardImage(product, entry.colorId)} style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%'}} resizeMode="cover" />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.92)']} locations={[0.42, 0.68, 1]} style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 112}} />
                {favoriteButton(product.id)}
                <View style={{position: 'absolute', left: 11, right: 11, bottom: 10}}>
                  <Text numberOfLines={1} style={{color:C.white, fontWeight: '900', fontSize: 14}}>{entry.title}</Text>
                  {!!entry.subtitle && <Text numberOfLines={1} style={{color: '#DFEBF5', fontWeight: '800', fontSize: 12, marginTop: 2}}>{entry.subtitle}</Text>}
                  <Text style={{color: '#F4F4F5', fontWeight: '800', fontSize: 12, marginTop: 3}}>{formatPriceRange(entry)}</Text>
                  {expanded ? null : colorDots(product)}
                </View>
              </View>
            </TouchableOpacity>
          ); })}
        </View>

        {!query && (
        <View style={{marginTop: 3, height: 210, borderRadius: 22, overflow: 'hidden', backgroundColor: '#050507', shadowColor: '#F59E0B', shadowOpacity: 0.4, shadowRadius: 16, shadowOffset: {width: 0, height: 6}, elevation: 8}}>
          {selectedCategory === 'gifts' ? (
            <Image source={shopCoupleBanner} style={{position: 'absolute', top: 0, right: 0, width: '76%', height: '100%'}} resizeMode="cover" />
          ) : selectedCategory === 'embroidered' ? (
            <Image source={shopEmbroideredBanner} style={{position: 'absolute', top: 0, right: 0, width: '58%', height: '100%'}} resizeMode="cover" />
          ) : ['bags', 'summer'].includes(selectedCategory) ? (
            <Image source={{uri: shopNewCategoryImages[`banner-${selectedCategory}`]}} style={{position: 'absolute', top: 0, right: 0, width: '62%', height: '100%'}} resizeMode="cover" />
          ) : (
            <Image
              source={
                selectedCategory === 'shoes'
                  ? productCardImage(SHOP_PRODUCTS.find((product: any) => product.id === 'winged-v-athletic-shoes'), 'white')
                  : selectedCategory === 'stickers'
                    ? shopCarSticker
                    : selectedCategory === 'kids'
                      ? productCardImage(SHOP_PRODUCTS.find((product: any) => product.id === 'vorqi-kids-hoodie'), 'white')
                      : productCardImage(SHOP_PRODUCTS.find((product: any) => product.id === 'winged-v-hoodie'), 'black')
              }
              style={{position: 'absolute', top: 0, right: 0, width: '58%', height: '100%'}}
              resizeMode="cover"
            />
          )}
          <LinearGradient colors={['rgba(0,0,0,0.96)', 'rgba(0,0,0,0.72)', 'transparent']} locations={[0, 0.48, 1]} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}} />
          <View style={{width: '56%', padding: 16, justifyContent: 'center'}}>
            <Image source={productLogo} style={{width: 82, height: 52}} resizeMode="contain" />
            <Text style={{color:C.white, fontSize: 24, fontWeight: '900', letterSpacing: 1}}>VORQYNE</Text>
            <Text style={{color: '#DFEBF5', fontSize: 10, fontWeight: '900', letterSpacing: 1.4, lineHeight: 15, marginTop: 4}}>YOUR WORLD.{'\n'}YOUR STAGE.</Text>
            <TouchableOpacity accessibilityLabel={tr("Fedezd fel a nagyobb katalógust ebben a kategóriában")} onPress={discoverShop} style={{marginTop: 12, borderRadius: 14, overflow: 'hidden', alignSelf: 'flex-start'}}>
              <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 7}}>
                <Text style={{color:C.white, fontWeight: '900'}}>{expanded ? tr("Kisebb katalógus") : 'Fedezd fel'}</Text>
                <Ionicons name="arrow-forward" size={16} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
        )}
        <Text style={{color: '#8E849E', fontSize: 11, fontWeight: '700', textAlign: 'center', marginTop: 10}}>{tr("Előkészített webshop · a rendelés hamarosan nyílik")}</Text>
        {selected && (
          <Modal visible transparent animationType="slide" onRequestClose={closeProduct}>
            <View style={{flex: 1, justifyContent: 'center', padding: 16, backgroundColor: 'rgba(0,0,0,0.82)'}}>
              <View style={{backgroundColor: C.bg, borderRadius: 28, padding: 18, maxHeight: '96%', shadowColor: '#000000', shadowOpacity: 0.7, shadowRadius: 24, shadowOffset: {width: 0, height: 8}, elevation: 12}}>
                <ScrollView showsVerticalScrollIndicator={false}>
                  <ScrollView
                    key={`${selected.id}-${colorId}`}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={(event) => setGalleryPage(Math.round(event.nativeEvent.contentOffset.x / galleryWidth))}
                    style={{width: galleryWidth, alignSelf: 'center'}}
                  >
                    {productGallery(selected, colorId).map((image) => (
                      <TouchableOpacity key={imageKey(image.source)} onPress={() => setZoomSrc(image.source)} style={{width: galleryWidth}}>
                        <LinearGradient colors={['#12202C', '#050507', '#071A33']} style={{borderRadius: 22, overflow: 'hidden'}}>
                          <Image source={image.source} style={{position: 'absolute', top: 0, left: 0, width: galleryWidth, height: galleryWidth, opacity: 0.38}} resizeMode="cover" />
                          <Image source={image.source} style={{width: galleryWidth, height: galleryWidth}} resizeMode="contain" />
                          <View style={{position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(0,0,0,0.62)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5}}>
                            <Text style={{color:'white', fontSize: 11, fontWeight: '900'}}>{image.label}</Text>
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <View style={{flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10}}>
                    {productGallery(selected, colorId).map((image, index) => (
                      <View key={imageKey(image.source)} style={{width: index === galleryPage ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: index === galleryPage ? '#F59E0B' : 'rgba(255,255,255,0.35)'}} />
                    ))}
                  </View>
                  <Text style={{color:C.muted, textAlign: 'center', marginTop: 8}}>Lapozz oldalra ({Math.min(galleryPage + 1, productGallery(selected, colorId).length)}/{productGallery(selected, colorId).length}) · Koppints a kép nagyításához</Text>
                  <Text style={{color:C.white, fontSize: 23, fontWeight: '900', marginTop: 15}}>{selected.name}</Text>
                  {!!selected.description && (
                    <Text style={{color:C.muted, marginTop: 6, lineHeight: 19}}>{selected.description}</Text>
                  )}
                  <Text style={{color:C.white, fontSize: 17, fontWeight: '900', marginTop: 6}}>{formatEuro(variantPriceCents(selected, colorId, variantId) || selected.priceMinCents)}</Text>
                  {selected.priceMinCents !== selected.priceMaxCents && (
                    <Text style={{color:C.muted, marginTop: 6}}>Ártartomány: {formatPriceRange(selected)} · a fenti ár a választott színre és méretre vonatkozik.</Text>
                  )}
                  {selected.categoryId === 'shoes' && (
                    <Text style={{color:C.muted, marginTop: 6}}>{tr("Minden cipőtípuson ugyanaz a szárnyas V logó szerepel.")}</Text>
                  )}

                  <Text style={{color:C.muted, fontWeight: '800', marginTop: 16}}>{tr("Alapszín")}</Text>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8}}>
                    {selected.colorOptions.map((color: any) => (
                      <TouchableOpacity
                        key={color.id}
                        disabled={!color.confirmed}
                        onPress={() => chooseColor(color.id)}
                        style={{paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, overflow: 'hidden', backgroundColor: C.panel2, opacity: color.confirmed ? 1 : 0.62}}
                      >
                        {colorId === color.id ? (
                          <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}} />
                        ) : null}
                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 7}}>
                          {!!color.swatch && (
                            <View style={{width: 14, height: 14, borderRadius: 7, backgroundColor: color.swatch === 'transparent' ? '#171717' : color.swatch}} />
                          )}
                          <Text style={{color:colorId === color.id ? 'white' : C.white, fontWeight: '900'}}>{color.label}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {selected.categoryId === 'stickers' && (
                    <Text style={{color:C.muted, marginTop: 9, lineHeight: 19}}>A design háttérszín nélkül, csak a szárnyas V logóval készül. A Printful fizikai matricaalapja fehér; valódi átlátszó autós matricához külön gyártó szükséges.</Text>
                  )}
                  {selected.colorListPending && selected.categoryId !== 'stickers' && (
                    <Text style={{color: '#FFD166', marginTop: 9, lineHeight: 19}}>{tr("A további Printful mockup képek színenként feltöltés alatt vannak.")}</Text>
                  )}

                  <Text style={{color:C.muted, fontWeight: '800', marginTop: 16}}>{selected.variantLabel}</Text>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8}}>
                    {selected.variants.map((variant: any) => {
                      const available = isVariantAvailable(selected, colorId, variant.id);
                      const soldOut = (selected.colorOptions.find((color: any) => color.id === colorId)?.unavailableVariantIds || []).includes(variant.id);
                      return (
                      <TouchableOpacity
                        key={variant.id}
                        disabled={!available}
                        onPress={() => setVariantId(variant.id)}
                        style={{paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, overflow: 'hidden', backgroundColor: C.panel2, opacity: available ? 1 : 0.42}}
                      >
                        {variantId === variant.id ? (
                          <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{position: 'absolute', top: 0, left: 0, right: 0, bottom: 0}} />
                        ) : null}
                        <Text style={{color:C.white, fontWeight: '900'}}>{variant.displayLabel || variant.label}{available ? ` · ${formatEuro(variantPriceCents(selected, colorId, variant.id))}` : soldOut ? ' · elfogyott' : ' · nem elérhető'}</Text>
                      </TouchableOpacity>
                      );
                    })}
                  </View>
                  {selected.modelListPending && (
                    <Text style={{color: '#FFD166', marginTop: 10, lineHeight: 19}}>{tr("A pontos telefonmodellek listája a Printful-katalógus szinkronizálása után kerül ide.")}</Text>
                  )}

                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 17}}>
                    <Text style={{color:C.muted, fontWeight: '800'}}>Darab</Text>
                    <TouchableOpacity accessibilityLabel={tr("Darabszám csökkentése")} onPress={() => setQty(Math.max(1, qty - 1))} style={{width: 38, height: 38, borderRadius: 19, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center'}}>
                      <Text style={{color:C.white, fontSize: 22, fontWeight: '900'}}>-</Text>
                    </TouchableOpacity>
                    <Text style={{color:C.white, fontWeight: '900'}}>{qty}</Text>
                    <TouchableOpacity accessibilityLabel={tr("Darabszám növelése")} onPress={() => setQty(Math.min(99, qty + 1))} style={{width: 38, height: 38, borderRadius: 19, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center'}}>
                      <Text style={{color:C.white, fontSize: 22, fontWeight: '900'}}>+</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity disabled={!!selected.modelListPending} onPress={addSelectedToCart} style={{marginTop: 18, borderRadius: 16, overflow: 'hidden', opacity: selected.modelListPending ? 0.55 : 1}}>
                    <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={{padding: 14, alignItems: 'center'}}>
                      <Text style={{color:C.white, fontWeight: '900'}}>{selected.modelListPending ? tr("Modelllista szinkronizálása után rendelhető") : tr("Kosárba")}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={closeProduct} style={{marginTop: 10, backgroundColor: C.panel2, borderRadius: 16, padding: 14, alignItems: 'center'}}>
                    <Text style={{color:C.white, fontWeight: '900'}}>{tr("Bezárás")}</Text>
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
                  <Text style={{color:C.muted, marginTop: 12}}>{tr("Koppints a visszakicsinyítéshez")}</Text>
                </TouchableOpacity>
              )}
            </View>
          </Modal>
        )}

        <VorqyneDialog
          visible={checkoutDialog}
          title="A rendelés még nem éles"
          message="A kosarad megmarad. A VORQYNE Webshop hamarosan indul; a valódi fizetés és rendelés az indulástól lesz elérhető."
          options={[{label: 'Értem', icon: 'checkmark-circle-outline', onPress: () => {}}]}
          onClose={() => setCheckoutDialog(false)}
        />
      </PullRefreshScrollView></KeyboardSafeView>
    </SafeAreaView>
  );
}
