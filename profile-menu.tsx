import {useTr,useT} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import {C} from '@/lib/theme';
import React, { useCallback, useState } from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { BrandMark, CoinMark } from './Brand';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';
import { displayAvatarUri } from '@/lib/avatarIdentity';
import { PullRefreshScrollView } from '@/components/PullRefresh';

export default function ProfileMenu() { const tr=useTr(); const t=useT();
 useAppTheme();
  const [coinBalance, setCoinBalance] = useState<number | null>(null);
  const [unlimitedCoins, setUnlimitedCoins] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [displayName, setDisplayName] = useState('VORQYNE');
  const [username, setUsername] = useState('@felhasználó');
  const [role, setRole] = useState('member');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      const user = auth.session?.user;
      if (!user) {
        if (alive) { setCoinBalance(null); setUnlimitedCoins(false); setUnreadNotifications(0); }
        return;
      }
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
    ...(role === 'owner' ? [{ icon: 'bed-outline', label: 'Veyra fotel', detail: 'Csak OWNER · Veyra figyel, kommunikáció és jóváhagyás', route: '/veyra-fotel', coin: false, color: '#EFD59A' }, { icon: 'hardware-chip-outline', label: 'VORQI háttér mód', detail: 'Csak OWNER · alapból ki, shadow javaslat', route: '/vorqi-owner', coin: false, color: '#BFE0EE' }, { icon: 'clipboard-outline', label: 'Naplózások', detail: 'Minden jogosult névre szóló naplója · csak OWNER', route: '/moderation-log', coin: false, color: '#EFD59A' }] : []),
    { icon: 'person-outline', label: 'Saját profil', detail: 'Profiladatok és bemutatkozás', route: '/profile-edit', coin: false, color: '#F1F6FB' },
    { icon: 'logo-bitcoin', label: 'COIN egyenleg', detail: coinBalance === null ? tr("Bejelentkezés szükséges") : unlimitedCoins ? tr("∞ COIN · LIVE ajándékokhoz") : coinBalance.toLocaleString('hu-HU') + ' COIN · LIVE ajándékokhoz', route: '/wallet', coin: true, color: '#FFDA78' },
    { icon: 'sparkles-outline', label: 'VORQYNE COIN extra', detail: 'Keretek, szerencsekerék, játékok · nincs pénzbeli értéke', route: '/frames', coin: false, color: '#FFDA78' },
    { icon: 'card-outline', label: 'Egyenleg kiutalása', detail: 'Kiutalás bankszámlára, saját devizanemben', route: '/payouts', coin: false, color: '#F1F6FB' },
    { icon: 'gift-outline', label: 'LIVE ajándékok', detail: 'LIVE ajándékok az élőzőnek', route: '/gifts', coin: false, color: '#CA9721' },
    { icon: 'bar-chart-outline', label: 'Bevételeim', detail: 'Alkotói központ és kimutatások', route: '/creator-center', coin: false, color: '#F1F6FB' },
    { icon: 'settings-outline', label: 'Beállítások', detail: 'Fiók, adatvédelem és megjelenés', route: '/settings', coin: false, color: '#F1F6FB' },
    { icon: 'notifications-outline', label: 'Értesítések', detail: unreadNotifications ? unreadNotifications + ' olvasatlan' : tr("Nincs új értesítés"), route: '/notifications', coin: false, color: '#F1F6FB' },
    { icon: 'stats-chart-outline', label: 'Statisztika', detail: 'Profil- és tartalomstatisztikák', route: '/stats', coin: false, color: '#BFE0EE' },
    { icon: 'trophy-outline', label: 'Ranglista és szintem', detail: 'LV1–100 · küldetések, jelvények, ranglista', route: '/leaderboard', coin: false, color: '#EFD59A' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><AuroraBackdrop />
      <PullRefreshScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 112 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr("Vissza")} style={{ flexDirection: 'row', alignItems: 'center', width: 82 }}>
            <Ionicons name="chevron-back" size={24} color="#F5C563" />
            <Text style={{ color: '#F5C563', fontSize: 15 }}>{tr("Vissza")}</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ color: '#FAFCFE', fontSize: 20, fontWeight: '900' }}>{t('profile')} {tr("menü")}</Text>
            <Text style={{ color: '#B9C2DC', fontSize: 12, marginTop: 3 }}>{tr("Fiók, egyenleg és beállítások")}</Text>
          </View>
          <View style={{ width: 82, alignItems: 'flex-end' }}>
            <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr("Bezárás")} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(20,24,48,0.82)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={21} color="#B9C2DC" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14, backgroundColor: 'rgba(20,24,48,0.72)', borderWidth: 1, borderColor: 'rgba(157,78,221,0.4)' }}>
          <View style={{ width: 64, height: 64, borderRadius: 14, borderWidth: 1.5, borderColor: '#F5C563', backgroundColor: '#0D1126', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {displayAvatarUri({ role, username, avatar_url: avatarUrl }) && role !== 'owner' ? <Image source={{ uri: displayAvatarUri({ role, username, avatar_url: avatarUrl })! }} style={{ width: 64, height: 64 }} /> : <BrandMark size={48} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FAFCFE', fontSize: 19, fontWeight: '900' }}>{displayName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Text style={{ color: '#B9C2DC', fontSize: 13 }}>{username}</Text>
              <VerifiedBadge role={role} height={16}/><LevelBadge level={0} compact role={role}/><OwnerBadge role={role} height={16}/>
            </View>
          </View>
          <View style={{ borderRadius: 999, borderWidth: 1, borderColor: 'rgba(245,197,99,0.65)', backgroundColor: 'rgba(245,197,99,0.10)', paddingHorizontal: 11, paddingVertical: 7 }}>
            <Text numberOfLines={1} style={{ color: '#F5C563', fontSize: 12, fontWeight: '800' }}>{coinBalance === null ? '—' : unlimitedCoins ? '∞' : coinBalance.toLocaleString('hu-HU')} {tr("COIN egyenleg")}</Text>
          </View>
        </View>

        {items.map(item => {
          const isVorqi = item.label === 'VORQI háttér mód';
          return (
            <TouchableOpacity key={item.label} onPress={() => router.push(item.route as any)} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={item.label}
              style={{ minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: 'rgba(20,24,48,0.72)', borderWidth: isVorqi ? 1.5 : 1, borderColor: isVorqi ? 'rgba(245,197,99,0.85)' : 'rgba(157,78,221,0.35)', marginBottom: 10, shadowColor: isVorqi ? '#F5C563' : '#000000', shadowOpacity: isVorqi ? 0.45 : 0.25, shadowRadius: 14, elevation: isVorqi ? 7 : 3 }}>
              {item.coin ? <CoinMark size={34} /> : <Ionicons name={item.icon as any} size={29} color="#F5C563" />}
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FAFCFE', fontSize: 16, fontWeight: '800' }}>{item.label}</Text>
                <Text numberOfLines={1} style={{ color: '#B9C2DC', fontSize: 12, marginTop: 3 }}>{item.detail}</Text>
              </View>
              {isVorqi ? (
                <View style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: 'rgba(245,197,99,0.28)', borderWidth: 1, borderColor: 'rgba(245,197,99,0.7)', justifyContent: 'center', paddingHorizontal: 3 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, alignSelf: 'flex-end', backgroundColor: '#F5C563' }} />
                </View>
              ) : <Ionicons name="chevron-forward" size={21} color="#F5C563" />}
            </TouchableOpacity>
          );
        })}
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
