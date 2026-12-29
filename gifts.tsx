import {useTr} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, ActivityIndicator, TouchableOpacity, TextInput, Modal, Alert, Image, KeyboardAvoidingView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useIsOwner } from '@/components/OwnerControls';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { C } from '@/lib/theme';
import { H, GlassCard, Chip, GlowButton } from '@/components/PremiumUI';
import { supabase } from './supabase';
import { CoinMark } from './Brand';
import { GiftArtwork, giftAccent, giftRarity } from '@/components/GiftArtwork';
import { NORMAL_GIFTS, mergeGiftCatalogue } from './lib/normalGifts';
import { PullRefreshScrollView } from '@/components/PullRefresh';

type Gift = { id: string; name: string; emoji?: string; coin_cost: number; rarity?: string; asset_url?: string | null };
const fallback: Gift[] = [
  ...NORMAL_GIFTS,
  { id: 'aether', name: 'AETHER', coin_cost: 120, rarity: 'premium' },
  { id: 'prisma', name: 'PRISMA', coin_cost: 250, rarity: 'premium' },
  { id: 'ignis', name: 'IGNIS', coin_cost: 900, rarity: 'epic' },
  { id: 'velocity', name: 'VELOCITY', coin_cost: 1800, rarity: 'epic' },
  { id: 'noctis', name: 'NOCTIS', coin_cost: 5000, rarity: 'legendary' },
  { id: 'nexus', name: 'NEXUS', coin_cost: 9000, rarity: 'legendary' },
];
const tabs = [{ label: 'Népszerű', key: 'all' }, { label: 'Normál', key: 'basic' }, { label: 'Prémium', key: 'premium' }, { label: 'Epikus', key: 'epic' }, { label: 'Legendás', key: 'legendary' }];

export default function Gifts() { const tr=useTr();
 useAppTheme();
  // Ákos döntése: ajándék csak LIVE adásban küldhető. Régi videós
  // hivatkozás (postId paraméter) nem nyit ajándékküldést sima videóhoz.
  const params = useLocalSearchParams<{ postId?: string }>();
  const [active, setActive] = useState('all');
  const [gifts, setGifts] = useState<Gift[]>(fallback);
  const [balance, setBalance] = useState<number | null>(null);
  const [unlimitedCoins, setUnlimitedCoins] = useState(false);
  const [loading, setLoading] = useState(false);
  const { isOwner, userId } = useIsOwner();
  const [editGift, setEditGift] = useState<Gift | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [renameGift, setRenameGift] = useState<Gift | null>(null);
  const [renameName, setRenameName] = useState('');
  const [renameReason, setRenameReason] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('basic');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [ownerBusy, setOwnerBusy] = useState(false);
  const refreshInFlight = useRef(false);
  const visible = useMemo(() => active === 'all' ? gifts : gifts.filter(g => g.rarity === active), [active, gifts]);

  const refreshStore = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    try {
      const work = (async () => {
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data: wallet, error: walletError } = await supabase.from('coin_wallets').select('*').eq('user_id', auth.user.id).maybeSingle();
          if (!walletError) {
            setBalance(wallet ? Number(wallet.balance) : 0);
            setUnlimitedCoins(!!wallet?.unlimited);
          }
        } else {
          setBalance(null);
          setUnlimitedCoins(false);
        }
        const { data, error } = await supabase.from('gifts').select('id,name,emoji,coin_cost,rarity,asset_url').eq('active', true).order('sort_order');
        if (!error && data?.length) setGifts(mergeGiftCatalogue(data as Gift[]) as Gift[]);
      })();
      // The catalogue fallback is already rendered. Never let a slow network
      // request leave the gift shop blank or blocked.
      await Promise.race([work, new Promise(resolve => setTimeout(resolve, 5000))]);
    } finally {
      refreshInFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void refreshStore().catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [refreshStore]);

  useFocusEffect(useCallback(() => {
    void refreshStore().catch(() => undefined);
  }, [refreshStore]));


  async function savePrice() {
    if (!editGift) return;
    const price = Number(editPrice);
    if (!Number.isFinite(price) || price <= 0) { Alert.alert('Árazás', tr("Adj meg pozitív COIN árat.")); return; }
    setOwnerBusy(true);
    const { error } = await supabase.rpc('owner_update_gift_price', { p_gift_id: editGift.id, p_coin_cost: Math.floor(price) });
    setOwnerBusy(false);
    if (error) Alert.alert('Árazás módosítása', error.message);
    else { setEditGift(null); void refreshStore(); }
  }
  async function saveRename() {
    if (!renameGift) return;
    const name = renameName.trim();
    if (name.length < 2) { Alert.alert('Ajándék neve', tr("Adj meg legalább 2 karakteres nevet.")); return; }
    setOwnerBusy(true);
    const { error } = await supabase.rpc('owner_rename_gift', { p_gift_id: renameGift.id, p_name: name, p_reason: renameReason.trim() || null });
    setOwnerBusy(false);
    if (error) Alert.alert('Ajándék nevének átírása', error.message);
    else { setGifts(current => current.map(x => x.id === renameGift.id ? { ...x, name } : x)); setRenameGift(null); setRenameReason(''); void refreshStore(); }
  }
  function deleteGift(g: Gift) {
    Alert.alert('Ajándék törlése mindenkinél', `A(z) ${g.name} ajándék minden felhasználónál eltűnik a boltból és LIVE küldésből. Folytatod?`, [
      { text: 'Mégse', style: 'cancel' },
      { text: 'Törlés mindenkinél', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('owner_delete_gift', { p_gift_id: g.id });
        if (error) Alert.alert('Ajándék törlése', error.message);
        else { setGifts(current => current.filter(x => x.id !== g.id)); void refreshStore(); }
      } },
    ]);
  }
  async function pickGiftImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!result.canceled && result.assets[0]?.uri) setNewImage(result.assets[0].uri);
  }
  async function uploadGift() {
    const price = Number(newPrice);
    if (!newName.trim() || !Number.isFinite(price) || price <= 0 || !newImage || !userId) {
      Alert.alert('Ajándék feltöltése', tr("Név, pozitív ár és átlátszó háttérű kép szükséges.")); return;
    }
    setOwnerBusy(true);
    try {
      const ext = (newImage.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
      const path = `${userId}/gifts/${Date.now()}.${ext}`;
      const blob = await (await fetch(newImage)).blob();
      const bytes = await new Response(blob).arrayBuffer();
      const { error: upError } = await supabase.storage.from('post-media')
        .upload(path, bytes, { contentType: blob.type || 'image/png', upsert: false });
      if (upError) throw upError;
      const { data: pub } = supabase.storage.from('post-media').getPublicUrl(path);
      const { error } = await supabase.rpc('owner_create_gift', {
        p_name: newName.trim(), p_coin_cost: Math.floor(price), p_rarity: newCategory, p_asset_url: pub.publicUrl,
      });
      if (error) throw error;
      setUploadOpen(false); setNewName(''); setNewPrice(''); setNewImage(null);
      void refreshStore();
      Alert.alert('Ajándék feltöltve', tr("Az ajándék mindenkinél elérhető, LIVE küldéskor automatikus belépő és eltűnő animációt kap."));
    } catch (e) {
      Alert.alert('Ajándék feltöltése', e instanceof Error ? e.message : tr("Nem sikerült a feltöltés."));
    } finally { setOwnerBusy(false); }
  }

  if (params.postId) {
    return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, paddingHorizontal: 18, paddingTop: 7 }}>
        <TouchableOpacity accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:8,marginBottom:6,alignSelf:'flex-start',paddingVertical:8,paddingRight:14}}><Ionicons name="chevron-back" size={22} color="white"/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
        <H title="LIVE ajándékok" sub="Ajándék csak LIVE adásban küldhető az élőzőnek, sima videóhoz nem." />
        <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>{tr("Ez a hivatkozás még egy videóhoz tartozott. Nyiss meg egy élő adást, és ott tudsz ajándékot küldeni.")}</Text></GlassCard>
        <GlowButton title="VISSZA A VIDEÓKHOZ" icon="play-circle" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} />
      </View>
    </SafeAreaView>;
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><PullRefreshScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{paddingHorizontal:18,paddingTop:7,paddingBottom:122}} showsVerticalScrollIndicator={false}>
    <TouchableOpacity accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')} style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:8,marginBottom:6,alignSelf:'flex-start',paddingVertical:8,paddingRight:14}}><Ionicons name="chevron-back" size={22} color="white"/><Text style={{color:C.white,fontWeight:'800'}}>Vissza</Text></TouchableOpacity>
    <H title="LIVE ajándékok" sub="Ajándékok, amelyeket nézőként COIN-ért küldhetsz az élőzőnek." />
    <LinearGradient colors={['#203B52', '#17152B', '#101523']} start={{x:0,y:0}} end={{x:1,y:1}} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 15, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: '#A3C5E266' }}>
      <CoinMark size={34} />
      <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: C.white, fontSize: 19, fontWeight: '900' }}>{unlimitedCoins ? '∞' : balance === null ? '—' : balance.toLocaleString('hu-HU')} COIN</Text><Text style={{ color: C.muted, fontSize: 10 }}>{tr("Elérhető COIN egyenleg · LIVE ajándékokhoz")}</Text></View>
      <TouchableOpacity onPress={() => router.push('/coin-purchase')} style={{ marginLeft: 'auto', flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 9, borderRadius: 12, backgroundColor: '#3E84C2' }}><Ionicons name="add-circle-outline" size={17} color="white"/><Text style={{ color:C.white, fontSize: 10, fontWeight: '900' }}>{tr("FELTÖLTÉS")}</Text></TouchableOpacity>
    </LinearGradient>
    {isOwner && <TouchableOpacity onPress={() => setUploadOpen(true)} accessibilityRole="button" accessibilityLabel={tr("OWNER ajándék feltöltése")}
      style={{ marginBottom: 12, padding: 13, borderRadius: 14, backgroundColor: '#23272F', alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
      <Ionicons name="cloud-upload-outline" size={19} color="white" />
      <Text style={{ color: 'white', fontWeight: '900' }}>{tr("OWNER · Ajándék feltöltése")}</Text>
    </TouchableOpacity>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{tabs.map(t => <Chip key={t.key} label={t.label} active={active === t.key} onPress={() => setActive(t.key)} />)}</View>
    {loading ? <ActivityIndicator color={C.purple} style={{ margin: 24 }} /> : visible.length === 0 ? <GlassCard><Text style={{ color: C.muted, textAlign: 'center' }}>{tr("Ebben a kategóriában még nincs elérhető ajándék.")}</Text></GlassCard> :
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 }}>
        {visible.map(g => {
          const accent = giftAccent(g.id, g.name);
          return <TouchableOpacity key={g.id} onPress={() => router.push({ pathname: '/gift-details', params: { giftId: g.id } })} activeOpacity={0.88} style={{ width: '48%', minHeight: 184, alignItems: 'center', justifyContent: 'center', backgroundColor:C.panel, borderColor: accent + '99', borderWidth: 1, borderRadius: 21, padding: 11, marginBottom: 10, shadowColor: accent, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: {width:0,height:0}, elevation: 4 }}>
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 70, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: accent + '12' }} />
            <GiftArtwork id={g.id} name={g.name} size={88} assetUrl={g.asset_url} rarity={g.rarity} />
            <Text numberOfLines={2} style={{ color: C.white, fontWeight: '900', marginTop: 7, letterSpacing: 0.4, textAlign: 'center' }}>{g.name}</Text>
            <Text style={{ color: accent, fontSize: 8, fontWeight: '900', letterSpacing: 1, marginTop: 2 }}>{giftRarity(g.id,g.name,g.rarity)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7, backgroundColor: '#080B16', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: accent + '55' }}>
              <CoinMark size={17} />
              <Text style={{ color: C.gold, fontWeight: '900', fontSize: 11 }}>{g.coin_cost.toLocaleString('hu-HU')} COIN</Text>
            </View>
            {isOwner && <View style={{ flexDirection: 'row', gap: 8, marginTop: 9 }}>
              <TouchableOpacity onPress={() => { setEditGift(g); setEditPrice(String(g.coin_cost)); }} accessibilityRole="button" accessibilityLabel={tr("OWNER árazás módosítása")}
                style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: '#21486A' }}>
                <Text style={{ color:C.white, fontSize: 10, fontWeight: '900' }}>{tr("Árazás")}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setRenameGift(g); setRenameName(g.name); setRenameReason(''); }} accessibilityRole="button" accessibilityLabel={tr("OWNER ajándék nevének átírása")}
                style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: '#1E3A5F' }}>
                <Text style={{ color:C.white, fontSize: 10, fontWeight: '900' }}>{tr("Név")}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteGift(g)} accessibilityRole="button" accessibilityLabel={tr("OWNER ajándék törlése mindenkinél")}
                style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: '#7F1D1D' }}>
                <Text style={{ color:C.white, fontSize: 10, fontWeight: '900' }}>{tr("Törlés")}</Text>
              </TouchableOpacity>
            </View>}
          </TouchableOpacity>;
        })}
      </View>}
    <GlowButton title="COIN FELTÖLTÉSE" icon="add-circle" onPress={() => router.push('/coin-purchase')} />

    <Modal visible={!!editGift} transparent animationType="slide" onRequestClose={() => setEditGift(null)}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: '#0C151D', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 34 }}>
          <Text style={{ color:C.white, fontSize: 19, fontWeight: '900' }}>Árazás módosítása · {editGift?.name}</Text>
          <Text style={{ color: C.muted, marginTop: 6 }}>{tr("Az új ár minden felhasználónál érvényes lesz.")}</Text>
          <TextInput value={editPrice} onChangeText={v => setEditPrice(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad"
            accessibilityLabel={tr("Új COIN ár")}
            style={{ marginTop: 14, color:C.white, backgroundColor:C.panel2, borderRadius: 14, padding: 14, fontSize: 17, fontWeight: '800' }} />
          <TouchableOpacity disabled={ownerBusy} onPress={savePrice} style={{ marginTop: 14, padding: 15, borderRadius: 15, backgroundColor: '#23272F', alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '900' }}>{tr("Ár mentése mindenkinél")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setEditGift(null)} style={{ marginTop: 8, padding: 12, alignItems: 'center' }}>
            <Text style={{ color: C.muted, fontWeight: '800' }}>Mégse</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
    <Modal visible={!!renameGift} transparent animationType="slide" onRequestClose={() => setRenameGift(null)}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: '#0C151D', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 34 }}>
          <Text style={{ color:C.white, fontSize: 19, fontWeight: '900' }}>{tr("Ajándék nevének átírása")}</Text>
          <Text style={{ color: C.muted, marginTop: 6 }}>Régi név: {renameGift?.name}. Az új név minden felhasználónál érvényes lesz, a módosítás naplózódik.</Text>
          <TextInput value={renameName} onChangeText={setRenameName} accessibilityLabel={tr("Ajándék új neve")} placeholder={tr("Új név")} placeholderTextColor="#8B84A8"
            style={{ marginTop: 14, color:C.white, backgroundColor:C.panel2, borderRadius: 14, padding: 14, fontSize: 17, fontWeight: '800' }} />
          <TextInput value={renameReason} onChangeText={setRenameReason} accessibilityLabel={tr("Névátírás oka, nem kötelező")} placeholder={tr("Ok (nem kötelező)")} placeholderTextColor="#8B84A8"
            style={{ marginTop: 12, color:C.white, backgroundColor:C.panel2, borderRadius: 14, padding: 14 }} />
          <TouchableOpacity disabled={ownerBusy} onPress={saveRename} style={{ marginTop: 14, padding: 15, borderRadius: 15, backgroundColor: '#23272F', alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '900' }}>{tr("Új név mentése mindenkinél")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setRenameGift(null)} style={{ marginTop: 8, padding: 12, alignItems: 'center' }}>
            <Text style={{ color: C.muted, fontWeight: '800' }}>Mégse</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
    <Modal visible={uploadOpen} transparent animationType="slide" onRequestClose={() => setUploadOpen(false)}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' }}>
        <ScrollView style={{ maxHeight: '88%', backgroundColor: '#0C151D', borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 34 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color:C.white, fontSize: 19, fontWeight: '900' }}>{tr("Ajándék feltöltése")}</Text>
          <Text style={{ color: C.muted, marginTop: 6, lineHeight: 19 }}>Átlátszó hátterű képet válassz. A név és az ár csak a kép alatt szerepel, a képen nem. Normál ajándék LIVE küldéskor automatikus belépő és eltűnő animációt kap.</Text>
          <TouchableOpacity onPress={pickGiftImage} style={{ marginTop: 14, minHeight: 120, borderRadius: 16, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center', padding: 12 }}>
            {newImage ? <Image source={{ uri: newImage }} resizeMode="contain" style={{ width: 110, height: 110 }} />
              : <><Ionicons name="image-outline" size={34} color="#9FC2E1" /><Text style={{ color:C.white, fontWeight: '800', marginTop: 8 }}>{tr("Átlátszó kép kiválasztása")}</Text></>}
          </TouchableOpacity>
          <TextInput value={newName} onChangeText={setNewName} placeholder={tr("Ajándék neve")} placeholderTextColor="#8B84A8"
            style={{ marginTop: 12, color:C.white, backgroundColor:C.panel2, borderRadius: 14, padding: 14 }} />
          <TextInput value={newPrice} onChangeText={v => setNewPrice(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder={tr("Ár COIN-ban")} placeholderTextColor="#8B84A8"
            style={{ marginTop: 12, color:C.white, backgroundColor:C.panel2, borderRadius: 14, padding: 14 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {[['basic',tr("Normál")],['premium',tr("Prémium")],['epic','Epikus'],['legendary',tr("Legendás")]].map(([key,label]) => (
              <TouchableOpacity key={key} onPress={() => setNewCategory(key)}
                style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: newCategory === key ? '#23272F' : '#162533', borderWidth: 1, borderColor: newCategory === key ? '#9FC2E1' : '#2D465C' }}>
                <Text style={{ color: 'white', fontWeight: '800' }}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity disabled={ownerBusy} onPress={uploadGift} style={{ marginTop: 16, padding: 15, borderRadius: 15, backgroundColor: ownerBusy ? '#3A414D' : '#23272F', alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '900' }}>{ownerBusy ? tr("Feltöltés…") : tr("Ajándék feltöltése mindenkinél")}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setUploadOpen(false)} style={{ marginTop: 8, padding: 12, alignItems: 'center' }}>
            <Text style={{ color: C.muted, fontWeight: '800' }}>Mégse</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  </PullRefreshScrollView></SafeAreaView>;
}
