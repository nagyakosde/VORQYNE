import {useTr} from '@/lib/i18n/translations';
import { useAppTheme } from '@/lib/appTheme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { C } from '@/lib/theme';
import React, { useCallback, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { supabase } from './supabase';
import { PrimaryNav } from '@/components/PrimaryNav';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { OwnerBadge } from '@/components/OwnerBadge';
import { LevelBadge } from '@/components/LevelBadge';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, LEVEL_GROUPS, LEVEL_SETTINGS_KEY, REQUIREMENT_LABELS, groupForLevel, levelForXp, requirementFor, xpForLevel, type LevelSettings } from '@/lib/levelSystem';

type Row = { id: string; username?: string; display_name?: string; role?: string; verified?: boolean; xp: number; level: number };
const TABS = ['Ranglista', 'Küldetések', 'Szintek'] as const;

export default function Leaderboard() { const tr=useTr();
  useAppTheme();
  const params = useLocalSearchParams<{tab?:string}>();
  const [tab, setTab] = useState<(typeof TABS)[number]>(params.tab==='Küldetések'?'Küldetések':params.tab==='Szintek'?'Szintek':'Ranglista');
  const [rows, setRows] = useState<Row[]>([]);
  const [role, setRole] = useState('member');
  const [myXp, setMyXp] = useState(0);
  const [loading, setLoading] = useState(true);
  const [backendLive, setBackendLive] = useState(false);
  const [settings, setSettings] = useState<LevelSettings>(DEFAULT_SETTINGS);
  const [editLevel, setEditLevel] = useState(11);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const saved = await AsyncStorage.getItem(LEVEL_SETTINGS_KEY);
      if (saved) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
    } catch {}
    const { data: auth } = await supabase.auth.getSession();
    const user = auth.session?.user;
    if (user) {
      const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
      if (me?.role) setRole(me.role);
      const { data: lvl, error } = await supabase.from('user_levels').select('xp,level').eq('user_id', user.id).maybeSingle();
      if (!error && lvl) { setBackendLive(true); setMyXp(Number(lvl.xp) || 0); }
    }
    const { data: lvls, error: lerr } = await supabase.from('user_levels').select('user_id,xp,level').order('xp', { ascending: false }).limit(100);
    if (!lerr && lvls?.length) {
      setBackendLive(true);
      const ids = lvls.map((l: any) => l.user_id);
      const { data: profs } = await supabase.from('profiles').select('id,username,display_name,role,verified').in('id', ids);
      const byId = Object.fromEntries((profs || []).map((p: any) => [p.id, p]));
      setRows(lvls.filter((l: any) => byId[l.user_id]?.role !== 'owner').map((l: any) => ({ id: l.user_id, xp: Number(l.xp) || 0, level: Number(l.level) || levelForXp(Number(l.xp) || 0), ...(byId[l.user_id] || {}) })));
    } else {
      const { data: profs } = await supabase.from('profiles').select('id,username,display_name,role,verified').limit(100);
      setRows((profs || []).filter((p: any) => p.role !== 'owner').map((p: any) => ({ ...p, xp: 0, level: 0 })));
    }
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const myLevel = levelForXp(myXp);
  const req = requirementFor(editLevel, settings);

  async function saveSettings(next: LevelSettings) {
    setSettings(next);
    await AsyncStorage.setItem(LEVEL_SETTINGS_KEY, JSON.stringify(next));
    const { error } = await supabase.from('level_settings').upsert({ id: 1, settings: next, updated_at: new Date().toISOString() });
    Alert.alert('Mentve', error ? tr("Helyben mentve. Éles backend aktiválás után mindenkinél érvényes lesz.") : tr("Mentve és backendbe írva."));
  }
  function saveLevelDraft() {
    const patch: any = {};
    for (const k of Object.keys(REQUIREMENT_LABELS)) {
      const v = draft[k];
      if (v !== undefined && v !== '') patch[k] = Math.max(0, Math.round(Number(v) || 0));
    }
    saveSettings({ ...settings, requirements: { ...settings.requirements, [editLevel]: { ...(settings.requirements[editLevel] || {}), ...patch } } });
    setDraft({});
  }

  const card = { borderRadius: 20, padding: 14, marginBottom: 10, backgroundColor: C.panel } as const;
  const input = { backgroundColor: C.input, color: C.white, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, minWidth: 90, textAlign: 'right' as const };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><AuroraBackdrop />
      {/* KeyboardSafeView: az OWNER szint-szerkesztő számmezői írás közben
          a billentyűzet felett maradnak (korábban semmi nem védte őket). */}
      <KeyboardSafeView>
      <PullRefreshScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 140 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
          <Ionicons name="trophy" size={30} />
          <Text style={{ color: C.white, fontSize: 24, fontWeight: '900', marginLeft: 8, flex: 1 }}>Ranglista</Text>
          <TouchableOpacity onPress={() => router.back()} accessibilityLabel={tr("Bezárás")} style={{ padding: 7 }}><Ionicons name="close" size={28} color="white" /></TouchableOpacity>
        </View>

        {role !== 'owner' && <LinearGradient colors={['#3A414D', '#23272F', '#12161D']} style={{ borderRadius: 24, padding: 16, marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ color: '#FAFCFE', fontSize: 18, fontWeight: '900' }}>{tr("Saját szinted")}</Text>
            <LevelBadge level={myLevel} role={role} />
          </View>
          <Text style={{ color: '#B9C2DC', marginTop: 6 }}>{myXp.toLocaleString('hu-HU')} XP{myLevel < 100 ? ` · következő szint: ${xpForLevel(myLevel + 1).toLocaleString('hu-HU')} XP` : ' · maximum szint'}</Text>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: '#12161D', marginTop: 10, overflow: 'hidden' }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: '#E3B95C', width: `${myLevel >= 100 ? 100 : Math.min(100, Math.max(0, (myXp - xpForLevel(myLevel)) / Math.max(1, xpForLevel(myLevel + 1) - xpForLevel(myLevel)) * 100))}%` }} />
          </View>
          {!backendLive && <Text style={{ color: '#BFE0EE', fontSize: 11, marginTop: 8 }}>Mindenki LV 0-ról indul. LIVE csak szintkapu után, kamu profilok ajándékkunyerálása ellen. XP gyűjtés éles backend aktiválás után indul; a feltételek már most állíthatók.</Text>}
        </LinearGradient>}

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          {TABS.map(t => (
            <TouchableOpacity key={t} onPress={() => setTab(t)} style={{ flex: 1, borderRadius: 999, paddingVertical: 10, alignItems: 'center', backgroundColor: tab === t ? '#E3B95C' : C.panel2 }}>
              <Text style={{ color: tab === t ? '#1A1405' : C.white, fontWeight: '900' }}>{tr(t)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? <ActivityIndicator color="#E3B95C" /> : tab === 'Ranglista' ? (
          rows.length === 0 ? <Text style={{ color: C.muted }}>{tr("Még nincs ranglista adat.")}</Text> :
          rows.map((row, i) => (
            <View key={row.id} style={[card, i < 3 ? { borderWidth: 1, borderColor: '#E3B95C' } : null]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ color: i < 3 ? '#E3B95C' : C.muted, fontSize: 18, fontWeight: '900', width: 34 }}>{i + 1}.</Text>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text numberOfLines={1} style={{ color: C.white, fontWeight: '900' }}>{row.display_name || row.username || 'VORQYNE-felhasználó'}</Text>
                    <VerifiedBadge role={row.role} verified={row.verified} height={16} /><OwnerBadge role={row.role} height={16} />
                  </View>
                  <View style={{ marginTop: 4 }}><LevelBadge level={row.level} compact role={row.role} /></View>
                </View>
                <Text style={{ color: C.white, fontWeight: '900' }}>{row.xp.toLocaleString('hu-HU')} XP</Text>
              </View>
            </View>
          ))
        ) : tab === 'Küldetések' ? (
          settings.missions.map(m => (
            <View key={m.id} style={card}>
              <Text style={{ color: '#E3B95C', fontSize: 11, fontWeight: '900' }}>{m.period.toUpperCase()}</Text>
              <Text style={{ color: C.white, fontWeight: '800', marginTop: 3 }}>{m.title}</Text>
              <Text style={{ color: C.muted, marginTop: 3 }}>Cél: {m.target} · Jutalom: +{m.xp} XP</Text>
            </View>
          ))
        ) : (
          LEVEL_GROUPS.map(g => (
            <View key={g.name} style={[card, { borderLeftWidth: 4, borderLeftColor: g.color }]}>
              <Text style={{ color: C.white, fontWeight: '900' }}>LV {g.min}–{g.max} · {g.name}</Text>
              <Text style={{ color: C.muted, marginTop: 3 }}>{xpForLevel(g.min).toLocaleString('hu-HU')} XP-tól</Text>
            </View>
          ))
        )}

        {role === 'owner' && (
          <View style={{ marginTop: 18 }}>
            <Text style={{ color: C.white, fontSize: 20, fontWeight: '900', marginBottom: 8 }}>{tr("OWNER szint-szerkesztő")}</Text>
            <View style={card}>
              <Text style={{ color: C.white, fontWeight: '900', marginBottom: 8 }}>{tr("LIVE kapu és XP")}</Text>
              {([['liveGateLevel', 'LIVE minimum szint'], ['liveGateFollowers', tr("LIVE minimum követő")], ['liveGateAccountDays', tr("Fiók minimum (nap)")], ['dailyXpCap', 'Napi XP plafon'], ['xpMultiplier', tr("XP szorzó")]] as const).map(([k, label]) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={{ color: C.muted, flex: 1 }}>{label}</Text>
                  <TextInput keyboardType="numeric" style={input} defaultValue={String(settings[k])}
                    onEndEditing={e => saveSettings({ ...settings, [k]: Math.max(0, Number(e.nativeEvent.text) || 0) })} />
                </View>
              ))}
            </View>
            <View style={card}>
              <Text style={{ color: C.white, fontWeight: '900' }}>{tr("Szint feltételei")}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 }}>
                <TouchableOpacity onPress={() => { setEditLevel(Math.max(0, editLevel - 1)); setDraft({}); }} style={{ padding: 8 }}><Ionicons name="chevron-back" size={24} /></TouchableOpacity>
                <LevelBadge level={editLevel} />
                <Text style={{ color: C.muted }}>{groupForLevel(editLevel).name}</Text>
                <TouchableOpacity onPress={() => { setEditLevel(Math.min(100, editLevel + 1)); setDraft({}); }} style={{ padding: 8 }}><Ionicons name="chevron-forward" size={24} /></TouchableOpacity>
              </View>
              {Object.entries(REQUIREMENT_LABELS).map(([k, label]) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={{ color: C.muted, flex: 1, paddingRight: 8 }}>{label}</Text>
                  <TextInput keyboardType="numeric" style={input} value={draft[k] ?? String((req as any)[k])}
                    onChangeText={v => setDraft(d => ({ ...d, [k]: v }))} />
                </View>
              ))}
              <TouchableOpacity onPress={saveLevelDraft} style={{ borderRadius: 999, paddingVertical: 12, alignItems: 'center', backgroundColor: '#E3B95C', marginTop: 6 }}>
                <Text style={{ color: '#1A1405', fontWeight: '900' }}>LV {editLevel} feltételeinek mentése</Text>
              </TouchableOpacity>
            </View>
            <View style={card}>
              <Text style={{ color: C.white, fontWeight: '900', marginBottom: 8 }}>{tr("Küldetések XP / cél")}</Text>
              {settings.missions.map((m, idx) => (
                <View key={m.id} style={{ marginBottom: 10 }}>
                  <Text style={{ color: C.muted }}>{m.title}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                    <TextInput keyboardType="numeric" style={[input, { flex: 1 }]} defaultValue={String(m.target)} accessibilityLabel={tr("Cél")}
                      onEndEditing={e => { const ms = [...settings.missions]; ms[idx] = { ...m, target: Math.max(1, Number(e.nativeEvent.text) || 1) }; saveSettings({ ...settings, missions: ms }); }} />
                    <TextInput keyboardType="numeric" style={[input, { flex: 1 }]} defaultValue={String(m.xp)} accessibilityLabel="XP"
                      onEndEditing={e => { const ms = [...settings.missions]; ms[idx] = { ...m, xp: Math.max(0, Number(e.nativeEvent.text) || 0) }; saveSettings({ ...settings, missions: ms }); }} />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </PullRefreshScrollView>
      </KeyboardSafeView>
      <PrimaryNav />
    </SafeAreaView>
  );
}
