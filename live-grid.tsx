import {useAppTheme} from '@/lib/appTheme';
import {C} from '@/lib/theme';
import React, { useEffect, useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ActivityIndicator, Image, ScrollView, Platform, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router } from 'expo-router';
import { supabase } from './supabase';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { BrandMark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';
import { loginFilmstripFrameSources } from '@/components/LoginFilmstripFrames';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';

export default function LiveGrid() {
 useAppTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.from('live_sessions')
          .select('id,host_id,title,category,current_viewers')
          .eq('status', 'live')
          .order('current_viewers', { ascending: false })
          .limit(50);
        if (error) throw error;
        const real = (data ?? []).filter((r: any) => !/teszt|ajándékpróba|ajandekproba/i.test(String(r.title || '')));
        const ids = [...new Set(real.map((r: any) => r.host_id))];
        if (ids.length) {
          const { data: profiles } = await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id', ids);
          const byId = new Map((profiles ?? []).map((p: any) => [p.id, p]));
          real.forEach((r: any) => { const p: any = byId.get(r.host_id); r.username = p?.username; r.display_name = p?.display_name; r.avatar_url = p?.avatar_url; r.role = p?.role; });
        }
        if (alive) setRows(real);
      } catch {
        if (alive) setRows([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const totalViewers = rows.reduce((sum, r) => sum + (Number(r.current_viewers) || 0), 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor:C.bg }}>
      <PullRefreshScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: (Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0) + 12, paddingBottom: 128 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <TouchableOpacity onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Vissza" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor:C.panel2, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="chevron-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <BrandMark size={42} />
            <Text style={{ color:C.white, fontSize: 22, fontWeight: '900', letterSpacing: 1.1, marginLeft: 8 }}>VORQYNE</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <LinearGradient colors={['#CA9721', '#CA9721']} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: 'white' }} />
            <Text style={{ color:C.white, fontSize: 12, fontWeight: '900', letterSpacing: 1 }}>LIVE</Text>
          </LinearGradient>
          {rows.length > 0 && <Text style={{ color: '#CFDCE8', fontSize: 13, fontWeight: '700' }}>{totalViewers} néző · {rows.length} élő adás</Text>}
        </View>
        <Text style={{ color:C.white, fontSize: 32, fontWeight: '900', marginTop: 12 }}>Élő most</Text>
        <Text style={{ color: '#B9B0C9', fontSize: 15, marginTop: 3, marginBottom: 18 }}>Válaszd ki, kit nézel.</Text>

        {loading ? <ActivityIndicator color="#CA9721" style={{ margin: 28 }} /> :
          rows.length === 0 ? (
            <View style={{ padding: 24, borderRadius: 26, backgroundColor:C.panel2, alignItems: 'center' }}>
              <Ionicons name="radio-outline" size={38} color="#CA9721" />
              <Text style={{ color:C.white, fontWeight: '900', fontSize: 17, marginTop: 11 }}>Még nincs aktív élő közvetítés</Text>
              <Text style={{ color: '#B9ACCA', fontSize: 13, marginTop: 6, textAlign: 'center', lineHeight: 19 }}>Amint elindul egy LIVE, itt jelenik meg rácsos nézetben.</Text>
              <TouchableOpacity onPress={() => router.push('/live-studio' as any)} accessibilityRole="button" style={{ marginTop: 16 }}>
                <LinearGradient colors={['#F2DCA8', '#DDBB72', '#B98A3E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: 22, paddingVertical: 12, borderRadius: 999 }}>
                  <Text style={{ color:C.white, fontWeight: '900', fontSize: 14 }}>LIVE indítása</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {rows.map((live: any, index: number) => (
                <TouchableOpacity key={live.id} onPress={() => router.push({ pathname: '/live-viewer', params: { sessionId: live.id } })} activeOpacity={0.92} accessibilityRole="button" accessibilityLabel={`${live.display_name || live.username || 'Alkotó'} élő adása`} style={{ width: '48.5%', height: 235, borderRadius: 26, overflow: 'hidden', backgroundColor:C.panel2, shadowColor: '#D8A52F', shadowOpacity: 0.3, shadowRadius: 15, elevation: 6 }}>
                  <Image source={loginFilmstripFrameSources[index % loginFilmstripFrameSources.length] as any} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
                  <LinearGradient colors={['transparent', '#020406F2']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 140 }} />
                  <View style={{ position: 'absolute', top: 11, left: 11, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <LinearGradient colors={['#CA9721', '#CA9721']} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: 'white' }} />
                      <Text style={{ color:C.white, fontSize: 11, fontWeight: '900' }}>LIVE</Text>
                    </LinearGradient>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#02040699', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 }}>
                      <Ionicons name="eye-outline" size={14} color="white" />
                      <Text style={{ color:C.white, fontSize: 11, fontWeight: '800' }}>{Number(live.current_viewers) || 0}</Text>
                    </View>
                  </View>
                  <View style={{ position: 'absolute', left: 13, right: 13, bottom: 13 }}>
                    <AvatarWithFrame size={40} uri={live.avatar_url} name={live.display_name || live.username} userId={live.host_id} />
                    <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:7}}><Text numberOfLines={1} style={{ color:C.white, fontSize: 15, fontWeight: '900' }}>{live.display_name || live.username || 'VORQYNE alkotó'}</Text><VerifiedBadge role={live.role} height={16}/><LevelBadge level={0} compact role={live.role}/><OwnerBadge role={live.role} height={16}/></View>
                    <Text numberOfLines={2} style={{ color: '#CFDCE8', fontSize: 12, marginTop: 2 }}>{live.title || live.category || 'Élő közvetítés'}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
      </PullRefreshScrollView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
