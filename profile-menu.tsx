import {useTr,useT} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import {C} from '@/lib/theme';
import React, { useCallback, useState } from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView, Image, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { BrandMark, CoinMark } from './Brand';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';
import { displayAvatarUri } from '@/lib/avatarIdentity';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VORQI_BG_ENABLED, VEYRA_FOTEL_ENABLED } from '@/lib/featureFlags';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scrollBottomPadding } from '@/lib/tokens';

export default function ProfileMenu() { const tr=useTr(); const t=useT(); const insets=useSafeAreaInsets();
 useAppTheme();
  const [coinBalance, setCoinBalance] = useState<number | null>(null);
  const [unlimitedCoins, setUnlimitedCoins] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [displayName, setDisplayName] = useState('VORQYNE');
  const [username, setUsername] = useState('@felhasználó');
  const [role, setRole] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [vorqiBackgroundOn, setVorqiBackgroundOn] = useState(false);

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      const user = auth.session?.user;
      if (!user) {
        if (alive) { setCoinBalance(null); setUnlimitedCoins(false); setUnreadNotifications(0); }
        return;
      }
      try { const raw = await AsyncStorage.getItem('@vorqyne/vorqi-shadow-config'); if (alive) setVorqiBackgroundOn(Boolean(raw && JSON.parse(raw).mode === 'shadow')); } catch {}
      const [{ data: wallet }, { count: unreadCount }, { data: profile }] = await Promise.all([
        supabase.from('coin_wallets').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('recipient_id', user.id).is('read_at', null),
        supabase.from('profiles').select('username,display_name,role,avatar_url').eq('id', user.id).maybeSingle(),
      ]);
      if (!alive) return;
      setCoinBalance(wallet ? Number(wallet.balance) : 0);
      setUnlimitedCoins(Boolean((wallet as any)?.unlimited));
      setUnreadNotifications(unreadCount ?? 0);
      if (profile) { setDisplayName(profile.display_name || 'VORQYNE'); setUsername(formatProfileHandle(profile)); setRole(profile.role || 'member'); setAvatarUrl(profile.avatar_url || null); }
    })();
    return () => { alive = false; };
  }, []));

  const items = [
     ...(role === 'owner' ? [...(VEYRA_FOTEL_ENABLED ? [{ icon: 'bed', label: 'Veyra fotel', detail: 'Csak OWNER - Veyra figyel, közösségi tér', route: '/veyra-fotel', coin: false, color: '#F59E0B' }] : []), ...(VORQI_BG_ENABLED ? [{ icon: 'hardware-chip', label: 'VORQI háttér mód', detail: vorqiBackgroundOn ? 'BEKAPCSOLVA · shadow mód, csak javaslat' : 'KIKAPCSOLVA · shadow mód, csak javaslat', route: '/vorqi-owner', coin: false, color: '#22D3EE' }] : []), { icon: 'clipboard', label: 'Naplózások', detail: 'Minden jogosult részére szóló naplója', route: '/moderation-log', coin: false, color: '#F59E0B' }] : []),
    { icon: 'person', label: 'Saját profil', detail: 'Profiladatok és bemutatkozás', route: '/profile-edit', coin: false, color: '#FFFFFF' },
    { icon: 'logo-bitcoin', label: 'COIN egyenleg', detail: coinBalance === null ? tr("Bejelentkezés szükséges") : unlimitedCoins ? tr("∞ COIN · LIVE ajándékokhoz") : coinBalance.toLocaleString('hu-HU') + ' COIN · LIVE ajándékokhoz', route: '/wallet', coin: true, color: '#F59E0B' },
    { icon: 'sparkles-outline', label: 'VORQYNE COIN extra', detail: 'Keretek, szerencsekerék, játékok', route: '/frames', coin: false, color: '#EC4899' },
    { icon: 'card', label: 'Egyenleg kiutalása', detail: 'Kiutalás bankszámlára, devizaszámlára', route: '/payouts', coin: false, color: '#FFFFFF' },
    { icon: 'gift', label: 'LIVE ajándékok', detail: 'LIVE ajándékok az előzőekből', route: '/gifts', coin: false, color: '#EC4899' },
    { icon: 'bar-chart-outline', label: 'Bevételeim', detail: 'Alkotói központ és kimutatások', route: '/creator-center', coin: false, color: '#9D4EDD' },
    { icon: 'settings', label: 'Beállítások', detail: 'Fiók, adatvédelem és megjelenés', route: '/settings', coin: false, color: '#FFFFFF' },
    { icon: 'notifications-outline', label: 'Értesítések', detail: unreadNotifications ? unreadNotifications + ' olvasatlan' : tr("Nincs új értesítés"), route: '/notifications', coin: false, color: '#EC4899' },
    { icon: 'stats-chart-outline', label: 'Statisztika', detail: 'Profil- és tartalomstatisztikák', route: '/stats', coin: false, color: '#22D3EE' },
    { icon: 'trophy-outline', label: 'Ranglista és szintem', detail: 'LV1–100 · küldetések, jelvények, ranglista', route: '/leaderboard', coin: false, color: '#F59E0B' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><AuroraBackdrop />
      <PullRefreshScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + 8, paddingBottom: scrollBottomPadding(insets.bottom) }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(157,77,221,0.30)' }}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr("Vissza")} style={{ flexDirection: 'row', alignItems: 'center', width: 82 }}>
            <Ionicons name="chevron-back" size={27} color="#F59E0B" />
            <Text style={{ color: '#F59E0B', fontSize: 17 }}>{tr("Vissza")}</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ color: '#FAFCFE', fontSize: 22, fontWeight: '900', textAlign: 'center' }}>{t('profile')} {tr("menü")}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={{ color: '#B9C2DC', fontSize: 13, marginTop: 3, textAlign: 'center' }}>{tr("Fiók, egyenleg és beállítások")}</Text>
          </View>
          <View style={{ width: 82, alignItems: 'flex-end' }}>
            <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr("Bezárás")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(15,23,42,0.82)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={21} color="#B9C2DC" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ borderRadius: 18, padding: 16, marginBottom: 12, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: 1, borderColor: 'rgba(157,77,221,0.4)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 72, height: 72, borderRadius: 16, borderWidth: 1.5, shadowColor: '#F59E0B', shadowOpacity: 0.5, shadowRadius: 14, elevation: 6, borderColor: '#F59E0B', backgroundColor: '#0D1326', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {displayAvatarUri({ role, username, avatar_url: avatarUrl }) ? <Image source={{ uri: displayAvatarUri({ role, username, avatar_url: avatarUrl })! }} style={{ width: 72, height: 72 }} /> : <BrandMark size={54} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FAFCFE', fontSize: 23, fontWeight: '900' }}>{displayName}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                <Text style={{ color: '#B9C2DC', fontSize: 13 }}>{username}</Text>
                <VerifiedBadge role={role} height={16}/><LevelBadge level={0} compact role={role}/><OwnerBadge role={role} height={16}/>
              </View>
            </View>
          </View>
          <View style={{ alignSelf: 'flex-start', marginTop: 12, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(245,158,11,0.65)', backgroundColor: 'rgba(245,158,11,0.10)', paddingHorizontal: 11, paddingVertical: 7 }}>
            <Text numberOfLines={1} style={{ color: '#F59E0B', fontSize: 12, fontWeight: '800' }}>{coinBalance === null ? '—' : unlimitedCoins ? '∞' : coinBalance.toLocaleString('hu-HU')} {tr("COIN egyenleg")}</Text>
          </View>
        </View>

        {items.map(item => {
          const isVorqi = item.label === 'VORQI háttér mód';
          return (
            <TouchableOpacity key={item.label} onPress={() => router.push(item.route as any)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={item.label}
              style={{ minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 13, borderRadius: 17, backgroundColor: 'rgba(13,19,38,0.72)', borderWidth: isVorqi ? 1.5 : 1, borderColor: isVorqi ? 'rgba(245,158,11,0.85)' : 'rgba(157,77,221,0.35)', marginBottom: 10, shadowColor: isVorqi ? '#F59E0B' : '#000000', shadowOpacity: isVorqi ? 0.45 : 0.25, shadowRadius: 14, elevation: isVorqi ? 7 : 3 }}>
              {item.coin ? <View style={{ width: 38, alignItems: 'center' }}><CoinMark size={36} /></View> : <View style={{ width: 38, alignItems: 'center' }}><Ionicons name={item.icon as any} size={32} color={item.color} /></View>}
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FAFCFE', fontSize: 17.5, fontWeight: '800' }}>{item.label}</Text>
                <Text numberOfLines={2} style={{ color: '#B9C2DC', fontSize: 13, lineHeight: 18, marginTop: 3 }}>{item.detail}</Text>
              </View>
              {isVorqi ? (
                <View style={{ width: 58, height: 32, borderRadius: 16, backgroundColor: vorqiBackgroundOn ? 'rgba(245,158,11,0.28)' : 'rgba(15,23,42,0.88)', borderWidth: 1, borderColor: vorqiBackgroundOn ? '#F59E0B' : 'rgba(255,255,255,0.18)', justifyContent: 'center', paddingHorizontal: 3 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, alignSelf: vorqiBackgroundOn ? 'flex-end' : 'flex-start', backgroundColor: vorqiBackgroundOn ? '#F59E0B' : '#64748B' }} />
                </View>
              ) : <Ionicons name="chevron-forward" size={23} color="#F59E0B" />}
            </TouchableOpacity>
          );
        })}
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
