import {useAppTheme} from '@/lib/appTheme';
import React, { useEffect, useState } from 'react';
import { formatProfileHandle } from '@/lib/profileName';
import { SafeAreaView, View, Text, FlatList, TouchableOpacity, ActivityIndicator, BackHandler } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { Screen, GlassCard } from '@/components/PremiumUI';
import { BrandMark, Wordmark } from '@/components/Brand';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import { OwnerModerationButton, useIsOwner } from '@/components/OwnerControls';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';

type RankedLive = { live_session_id: string; host_id: string; title: string; category: string; current_viewers: number; peak_viewers: number; activity_score: number; gift_coins_total: number; top_score: number };
type LiveRow = RankedLive & { username?: string | null; display_name?: string | null; avatar_url?: string | null; role?: string | null };

export default function Live() {
 useAppTheme();
  const [rows, setRows] = useState<LiveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'Top' | 'Élő'>('Top');
  const { isOwner } = useIsOwner();

  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { router.dismissTo('/home'); return true; }); return () => sub.remove(); }, []);
  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      const source = tab === 'Top' ? 'live_top_ranking' : 'live_sessions';
      const { data, error } = tab === 'Top'
        ? await supabase.from(source).select('live_session_id,host_id,title,category,current_viewers,peak_viewers,activity_score,gift_coins_total,top_score').limit(50)
        : await supabase.from(source).select('id,host_id,title,category,current_viewers,peak_viewers,activity_score,gift_coins_total').eq('status','live').order('current_viewers',{ascending:false}).limit(50);
      if (error) {
        if (alive) { setRows([]); setLoading(false); }
        return;
      }
      const mapped = (data ?? []).filter((r:any)=>!/teszt|ajándékpróba|ajandekproba/i.test(String(r.title||''))).map((r: any) => ({ ...r, live_session_id: r.live_session_id ?? r.id, top_score: r.top_score ?? 0 })) as LiveRow[];
      const ids = [...new Set(mapped.map(r => r.host_id))];
      if (ids.length) {
        const { data: profiles } = await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id', ids);
        const byId = new Map((profiles ?? []).map(p => [p.id, p]));
        mapped.forEach(r => { const p = byId.get(r.host_id); r.username = p?.username; r.display_name = p?.display_name; r.avatar_url = (p as any)?.avatar_url; r.role = (p as any)?.role; });
      }
      if (alive) { setRows(mapped); setLoading(false); }
    })();
    return () => { alive = false; };
  }, [tab]);

  const format = (n: number) => n >= 1000000 ? (n / 1000000).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(n);

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <Screen>
      <View style={{height:70}}/>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Vissza a kezdőlapra" onPress={() => router.dismissTo('/home')} style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:8,marginBottom:6,alignSelf:'flex-start',paddingVertical:8,paddingRight:14}}><Ionicons name="chevron-back" size={22} color="white"/><Text style={{color:C.white,fontWeight:'800'}}>Vissza a kezdőlapra</Text></TouchableOpacity>
      <View style={{flexDirection:'row',alignItems:'center',gap:11,marginTop:5,marginBottom:8}}>
        <BrandMark size={44}/>
        <View style={{alignItems:'flex-start'}}>
          <Wordmark compact/>
          <Text style={{color:'#BCD4E9',fontSize:9,fontWeight:'800',letterSpacing:2.4,marginTop:2}}>LIVE KÖZÖSSÉG</Text>
        </View>
      </View>
      <Text style={{color:C.muted,fontSize:13,lineHeight:19,marginBottom:8}}>Élő közvetítések és a közösség aktuális rangsora.</Text>
      <View style={{ flexDirection: 'row', backgroundColor: C.panel, padding: 4, borderRadius: 15, marginBottom: 16 }}>
        {(['Top','Élő'] as const).map(item => <TouchableOpacity key={item} onPress={() => setTab(item)} style={{ flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center', backgroundColor: tab === item ? '#31608A' : 'transparent' }}><Text style={{ color:tab === item ? 'white' : C.white, fontWeight: '900' }}>{item === 'Top' ? '🏆 TOP RANGSOR' : '● ÉLŐ MOST'}</Text></TouchableOpacity>)}
      </View>
      <GlassCard style={{ backgroundColor: C.panel2, borderColor: '#C9A24B' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Ionicons name="trophy" size={22} color="#F6C85F"/><Text style={{ color: C.white, fontWeight: '900', fontSize: 17 }}>LIVE TOP</Text></View>
        <Text style={{ color: C.muted, marginTop: 7, lineHeight: 19 }}>A rangsort a nézettség, a nézői aktivitás és az ajándékok együtt határozzák meg.</Text>
        <TouchableOpacity onPress={() => router.push('/live-studio')} style={{ marginTop: 14, padding: 13, backgroundColor: '#23272F', borderRadius: 13, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}><Ionicons name="radio" size={18} color="white"/><Text style={{ color: 'white', fontWeight: '900' }}>LIVE stúdió megnyitása</Text></TouchableOpacity>
      </GlassCard>
      {loading ? <ActivityIndicator color={C.purple} style={{ marginTop: 28 }}/> : rows.length === 0 ?
        <GlassCard><Text style={{ color: C.white, fontWeight: '800' }}>Még nincs aktív élő közvetítés</Text><Text style={{ color: C.muted, marginTop: 6 }}>Amint elindulnak az első LIVE adások, itt jelenik meg a rangsor.</Text></GlassCard> :
        <FlatList scrollEnabled={false} data={rows} keyExtractor={item => item.live_session_id} renderItem={({ item, index }) =>
          <TouchableOpacity activeOpacity={0.85} onPress={() => router.push({ pathname: '/live-viewer', params: { sessionId: item.live_session_id } })}>
            <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: index === 0 ? '#C69B46' : C.line }}>
              <View style={{ width: 35, height: 35, borderRadius: 12, backgroundColor: index < 3 ? '#553A22' : '#242238', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: index < 3 ? '#F6C85F' : C.white, fontWeight: '900' }}>{index + 1}</Text></View>
              <AvatarWithFrame size={44} uri={item.avatar_url} name={item.display_name||item.username} userId={item.host_id}/><View style={{ flex: 1 }}><View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text style={{ color: C.white, fontWeight: '900' }}>{item.display_name || formatProfileHandle(item)}</Text><VerifiedBadge role={item.role} height={17}/><LevelBadge level={0} compact role={item.role}/><OwnerBadge role={item.role} height={17}/></View><Text numberOfLines={1} style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{item.title} · {item.category}</Text><Text style={{ color: '#BCD5EA', fontSize: 10, marginTop: 5 }}>Nézők {format(item.current_viewers)} · Ajándék {format(item.gift_coins_total)} COIN</Text></View>
              <View style={{ alignItems: 'center' }}><View style={{ backgroundColor: '#E11D48', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 4 }}><Text style={{ color:C.white, fontWeight: '900', fontSize: 9 }}>LIVE</Text></View><Text style={{ color: C.white, fontSize: 12, fontWeight: '900', marginTop: 7 }}>{tab === 'Top' ? format(item.top_score) + ' P' : format(item.current_viewers)}</Text></View>
              {isOwner && <OwnerModerationButton compact targetUserId={item.host_id} targetName={item.display_name || item.username || undefined} mode="live" sessionId={item.live_session_id} onDone={() => setRows(current => current.filter(x => x.live_session_id !== item.live_session_id))} />}
            </GlassCard>
          </TouchableOpacity>} />}
      <Text style={{ color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 8 }}>A Top-pontszám súlyozása: nézettség 40%, aktivitás 30%, ajándékok 30%. A pontszámok az aktív LIVE-ok egymáshoz viszonyított értékei.</Text>
    </Screen>
    <PrimaryNav />
  </SafeAreaView>;
}
