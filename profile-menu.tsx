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
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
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
    ...(role === 'owner' ? [{ icon: 'eye-outline', label: 'Veyra fotel', detail: 'Csak OWNER · Veyra figyel, kommunikáció és jóváhagyás', route: '/veyra-fotel', coin: false, color: '#EFD59A' }, { icon: 'shield-checkmark-outline', label: 'VORQI háttér mód', detail: 'Csak OWNER · alapból ki, shadow javaslat', route: '/vorqi-owner', coin: false, color: '#BFE0EE' }, { icon: 'document-text-outline', label: 'Naplózások', detail: 'Minden jogosult névre szóló naplója · csak OWNER', route: '/moderation-log', coin: false, color: '#EFD59A' }] : []),
    { icon: 'person-outline', label: 'Saját profil', detail: 'Profiladatok és bemutatkozás', route: '/profile-edit', coin: false, color: '#F1F6FB' },
    { icon: 'wallet-outline', label: 'COIN egyenleg', detail: coinBalance === null ? tr("Bejelentkezés szükséges") : unlimitedCoins ? tr("∞ COIN · LIVE ajándékokhoz") : coinBalance.toLocaleString('hu-HU') + ' COIN · LIVE ajándékokhoz', route: '/wallet', coin: true, color: '#FFDA78' },
    { icon: 'sparkles-outline', label: 'VORQYNE COIN extra', detail: 'Keretek, szerencsekerék, játékok · nincs pénzbeli értéke', route: '/frames', coin: false, color: '#FFDA78' },
    { icon: 'cash-outline', label: 'Egyenleg kiutalása', detail: 'Kiutalás bankszámlára, saját devizanemben', route: '/payouts', coin: false, color: '#F1F6FB' },
    { icon: 'gift-outline', label: 'LIVE ajándékok', detail: 'LIVE ajándékok az élőzőnek', route: '/gifts', coin: false, color: '#CA9721' },
    { icon: 'bar-chart-outline', label: 'Bevételeim', detail: 'Alkotói központ és kimutatások', route: '/creator-center', coin: false, color: '#F1F6FB' },
    { icon: 'settings-outline', label: 'Beállítások', detail: 'Fiók, adatvédelem és megjelenés', route: '/settings', coin: false, color: '#F1F6FB' },
    { icon: 'notifications-outline', label: 'Értesítések', detail: unreadNotifications ? unreadNotifications + ' olvasatlan' : tr("Nincs új értesítés"), route: '/notifications', coin: false, color: '#F1F6FB' },
    { icon: 'stats-chart-outline', label: 'Statisztika', detail: 'Profil- és tartalomstatisztikák', route: '/stats', coin: false, color: '#BFE0EE' },
    { icon: 'trophy-outline', label: 'Ranglista és szintem', detail: 'LV1–100 · küldetések, jelvények, ranglista', route: '/leaderboard', coin: false, color: '#EFD59A' },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}><AuroraBackdrop />
      <PullRefreshScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 118 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
          <BrandMark size={46} />
          <Text style={{ color:C.white, fontSize: 19, fontWeight: '900', letterSpacing: 1.2, marginLeft: 8, flex: 1 }}>VORQYNE</Text>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr("Bezárás")} style={{ padding: 7 }}>
            <Ionicons name="close" size={28} color="white" />
          </TouchableOpacity>
        </View>

        <View style={{flexDirection:'row',alignItems:'flex-end',marginTop:14,marginBottom:16}}>
          <Text style={{ color:C.white, fontSize: 30, fontWeight: '900' }}>{t('profile')} </Text>
          <Text style={{ color: '#CA9721', fontSize: 30, fontWeight: '900' }}>{tr("menü")}</Text>
          <Text style={{ color:C.muted, fontSize: 11, marginLeft: 'auto', textAlign: 'right', maxWidth: 130 }}>{tr("Fiók, egyenleg és beállítások egy helyen")}</Text>
        </View>

        <LinearGradient colors={[C.panel2,C.panel]} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:24,padding:16,flexDirection:'row',alignItems:'center',gap:13,marginBottom:14}}>
          {displayAvatarUri({ role, username, avatar_url: avatarUrl }) ? <Image source={{ uri: displayAvatarUri({ role, username, avatar_url: avatarUrl })! }} style={{width:64,height:64,borderRadius:32}} /> : <View style={{width:64,height:64,borderRadius:32,backgroundColor:'transparent',alignItems:'center',justifyContent:'center'}}><BrandMark size={48} /></View>}
          <View style={{flex:1}}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{color:C.white,fontSize:17,fontWeight:'900'}}>{displayName}</Text>
            <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:3}}><Text style={{color:C.muted,fontSize:12}}>{username}</Text><VerifiedBadge role={role} height={17}/><LevelBadge level={0} compact role={role}/><OwnerBadge role={role} height={17}/></View>
          </View>
          <View style={{alignItems:'flex-end'}}>
            <Text style={{color:C.white,fontSize:22,fontWeight:'900'}}>{coinBalance===null ? '—' : unlimitedCoins ? '∞' : coinBalance.toLocaleString('hu-HU')}</Text>
            <Text style={{color:C.muted,fontSize:10,marginTop:2}}>{tr("COIN egyenleg")}</Text>
          </View>
        </LinearGradient>

        <LinearGradient colors={[C.panel, C.panel]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 26, padding: 10, shadowColor: '#CA9721', shadowOpacity: 0.22, shadowRadius: 16 }}>
          {items.map((item, itemIndex) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={{ minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 18, backgroundColor: C.panel2, marginBottom: 8 }}
            >
              <LinearGradient colors={item.coin ? ['#F5C563','#E8B34B','#C6932C'] : ([['rgba(157,78,221,0.55)','#141830'],['#F2DCA8','#B98A3E'],['#DCEEF6','#A8CBDD'],['#EFE3D2','#D8C3A5'],['#E7EAEE','#B9C0C9']] as const)[itemIndex % 5]} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:48,height:48,borderRadius:14,alignItems:'center',justifyContent:'center'}}>{item.coin ? <CoinMark size={30} /> : <Ionicons name={item.icon as any} size={25} color={item.color} />}</LinearGradient>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: C.white, fontSize: 15, fontWeight: '800' }}>{item.label}</Text>
                <Text numberOfLines={1} style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{item.detail}</Text>
              </View>
              {item.coin && coinBalance !== null && <Text style={{ color: '#FFDA78', fontSize: 15, fontWeight: '900' }}>{unlimitedCoins ? '∞' : coinBalance.toLocaleString('hu-HU')}</Text>}
              <Ionicons name="chevron-forward" size={20} color="#CDDFEF" />
            </TouchableOpacity>
          ))}
        </LinearGradient>
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}

