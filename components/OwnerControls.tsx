import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { supabase } from '../supabase';
import { MODERATION_REASONS, banHours, isBanActive, type BanUnit } from '../lib/ownerControls';

/** Csak a backend profiles.role='owner' fióknál igaz; minden írás RPC-n megy,
 * ahol a szerver újra ellenőrzi az owner szerepkört. */
export function useIsOwner() {
  const [isOwner, setIsOwner] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user?.id ?? null;
      if (!alive) return;
      setUserId(uid);
      if (!uid) return;
      const { data } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle();
      if (alive) setIsOwner(data?.role === 'owner');
    })().catch(() => undefined);
    return () => { alive = false; };
  }, []);
  return { isOwner, userId };
}

export function ownerDeleteVideo(postId: string, onDeleted?: () => void) {
  Alert.alert('Videó törlése mindenkinél', 'A videó az egész VORQYNE-ban eltűnik, minden felhasználónál. Folytatod?', [
    { text: 'Mégse', style: 'cancel' },
    { text: 'Törlés mindenkinél', style: 'destructive', onPress: async () => {
      const { error } = await supabase.rpc('owner_delete_post', { p_post_id: postId });
      if (error) Alert.alert('Törlés', error.message);
      else onDeleted?.();
    } },
  ]);
}

type ModerationProps = {
  targetUserId: string;
  targetName?: string;
  mode: 'user' | 'live';
  sessionId?: string;
  label?: string;
  compact?: boolean;
  onDone?: () => void;
};

export function OwnerModerationButton({ targetUserId, targetName, mode, sessionId, label, compact, onDone }: ModerationProps) {
  const [open, setOpen] = useState(false);
  const [permanent, setPermanent] = useState(false);
  const [unit, setUnit] = useState<BanUnit>('hour');
  const [amount, setAmount] = useState('24');
  const [reason, setReason] = useState<string>(MODERATION_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [banUntil, setBanUntil] = useState<string | null>(null);
  useEffect(() => { if (!open) return; let alive=true; supabase.from('profiles').select(mode==='user'?'banned_until':'live_banned_until').eq('id',targetUserId).maybeSingle().then(({data})=>{if(alive)setBanUntil((data as any)?.[mode==='user'?'banned_until':'live_banned_until']??null);}); return ()=>{alive=false;}; }, [open,mode,targetUserId]);

  async function stopLive() {
    if (!sessionId) return;
    Alert.alert('LIVE leállítása', 'Az élő adás minden nézőnél azonnal véget ér. Folytatod?', [
      { text: 'Mégse', style: 'cancel' },
      { text: 'Leállítás', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('owner_stop_live', { p_session_id: sessionId });
        if (error) Alert.alert('LIVE leállítása', error.message);
        else { setOpen(false); onDone?.(); }
      } },
    ]);
  }

  async function submitBan() {
    const finalReason = customReason.trim() || reason;
    setBusy(true);
    try {
      const hours = banHours(Number(amount), unit, permanent);
      const rpc = mode === 'user' ? 'owner_ban_user' : 'owner_ban_live';
      const { data, error } = await supabase.rpc(rpc, {
        p_target_user_id: targetUserId, p_hours: hours, p_reason: finalReason,
      });
      if (error) throw error;
      // Automatikus e-mail: az RPC outboxba teszi, az Edge Function küldi.
      const actionId = (data as any)?.action_id ?? data;
      let mailSent = false;
      if (actionId) {
        const { error: mailError } = await supabase.functions.invoke('moderation-email', { body: { actionId } });
        mailSent = !mailError;
        if (mailError) console.warn('moderation-email pending', mailError.message);
      }
      const mailNote = mailSent ? 'Az értesítő e-mail kiküldve.' : 'Az értesítő e-mail még függőben van (küldési beállítás hiányzik), nem ment ki.';
      setOpen(false);
      Alert.alert(mode === 'user' ? 'Felhasználó tiltva' : 'LIVE tiltva',
        permanent ? `Végleges tiltás érvényes az egész alkalmazásban. ${mailNote}`
          : `Tiltás ${amount} ${unit === 'day' ? 'napra' : 'órára'} érvényes az egész alkalmazásban. ${mailNote}`);
      onDone?.();
    } catch (e) {
      Alert.alert('Tiltás', e instanceof Error ? e.message : 'Nem sikerült a tiltás.');
    } finally { setBusy(false); }
  }

  async function submitUnban() {
    Alert.alert(mode==='user'?'Tiltás feloldása':'LIVE tiltás feloldása','A tiltás azonnal megszűnik az egész alkalmazásban. Folytatod?',[
      {text:'Mégse',style:'cancel'},
      {text:'Feloldás',onPress:async()=>{setBusy(true);const {error}=await supabase.rpc(mode==='user'?'owner_unban_user':'owner_unban_live',{p_target_user_id:targetUserId,p_reason:customReason.trim()||'OWNER feloldotta a tiltást'});setBusy(false);if(error)Alert.alert('Feloldás',error.message);else{setBanUntil(null);setOpen(false);Alert.alert('Feloldva','A tiltás megszűnt.');onDone?.();}}},
    ]);
  }
  const chip = (active: boolean) => ({
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    backgroundColor: active ? '#7C3AED' : '#1B1633', borderWidth: 1, borderColor: active ? '#C084FC' : '#3B2D5C',
  });
  return <>
    <TouchableOpacity onPress={() => setOpen(true)} accessibilityRole="button"
      accessibilityLabel={label ?? (mode === 'user' ? 'Felhasználó tiltása OWNER joggal' : 'LIVE kezelése OWNER joggal')}
      style={compact
        ? { width: 36, height: 36, borderRadius: 18, backgroundColor: '#7F1D1D', alignItems: 'center', justifyContent: 'center' }
        : { marginTop: 10, padding: 13, borderRadius: 14, backgroundColor: '#7F1D1D', alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
      <Ionicons name="shield-outline" size={compact ? 18 : 19} color="white" />
      {!compact && <Text style={{ color: 'white', fontWeight: '900' }}>{label ?? (mode === 'user' ? 'OWNER · Felhasználó tiltása' : 'OWNER · LIVE kezelése')}</Text>}
    </TouchableOpacity>
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' }}>
        <ScrollView style={{ maxHeight: '88%', backgroundColor: '#0D0A1F', borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 34 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: 'white', fontSize: 20, fontWeight: '900' }}>{mode === 'user' ? 'Felhasználó tiltása' : 'LIVE tiltása'}{targetName ? ` · ${targetName}` : ''}</Text>
          <Text style={{ color: C.muted, marginTop: 6, lineHeight: 19 }}>A tiltás az egész alkalmazásban érvényes minden felhasználóra, nem csak nálad rejt el tartalmat. Az okról automatikus e-mail megy a felhasználónak.</Text>
          {isBanActive(banUntil) && (
            <TouchableOpacity disabled={busy} onPress={submitUnban} style={{ marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: '#047857', alignItems: 'center' }}>
              <Text style={{ color: 'white', fontWeight: '900' }}>{mode==='user'?'Felhasználó tiltásának feloldása':'LIVE tiltás feloldása'}{banUntil==='infinity'?' (végleges)':''}</Text>
            </TouchableOpacity>
          )}
          {mode === 'live' && !!sessionId && (
            <TouchableOpacity onPress={stopLive} style={{ marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: '#E11D48', alignItems: 'center' }}>
              <Text style={{ color: 'white', fontWeight: '900' }}>LIVE azonnali leállítása minden nézőnél</Text>
            </TouchableOpacity>
          )}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
            <TouchableOpacity style={chip(!permanent)} onPress={() => setPermanent(false)}><Text style={{ color: 'white', fontWeight: '800' }}>Ideiglenes</Text></TouchableOpacity>
            <TouchableOpacity style={chip(permanent)} onPress={() => setPermanent(true)}><Text style={{ color: 'white', fontWeight: '800' }}>Végleges</Text></TouchableOpacity>
            {!permanent && <>
              <TouchableOpacity style={chip(unit === 'hour')} onPress={() => setUnit('hour')}><Text style={{ color: 'white', fontWeight: '800' }}>Órában</Text></TouchableOpacity>
              <TouchableOpacity style={chip(unit === 'day')} onPress={() => setUnit('day')}><Text style={{ color: 'white', fontWeight: '800' }}>Napban</Text></TouchableOpacity>
            </>}
          </View>
          {!permanent && <TextInput value={amount} onChangeText={v => setAmount(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad"
            accessibilityLabel="Tiltás időtartama"
            style={{ marginTop: 12, color: 'white', backgroundColor: '#171233', borderRadius: 14, padding: 14, fontSize: 17, fontWeight: '800' }} />}
          <Text style={{ color: 'white', fontWeight: '900', marginTop: 18, marginBottom: 8 }}>Tiltás oka</Text>
          <View style={{ gap: 8 }}>
            {MODERATION_REASONS.map(r => (
              <TouchableOpacity key={r} onPress={() => { setReason(r); setCustomReason(''); }}
                style={{ padding: 12, borderRadius: 13, backgroundColor: reason === r && !customReason ? '#3B1D6E' : '#171233', borderWidth: 1, borderColor: reason === r && !customReason ? '#A855F7' : '#2B2150' }}>
                <Text style={{ color: 'white', fontWeight: '700' }}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput value={customReason} onChangeText={setCustomReason} placeholder="Egyéni ok (opcionális)" placeholderTextColor="#8B84A8"
            style={{ marginTop: 12, color: 'white', backgroundColor: '#171233', borderRadius: 14, padding: 14 }} />
          <TouchableOpacity disabled={busy} onPress={submitBan}
            style={{ marginTop: 18, padding: 15, borderRadius: 15, backgroundColor: busy ? '#4B3A6B' : '#DC2626', alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: '900' }}>{busy ? 'Tiltás folyamatban…' : permanent ? 'Végleges tiltás mindenhol' : 'Ideiglenes tiltás mindenhol'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setOpen(false)} style={{ marginTop: 10, padding: 13, alignItems: 'center' }}>
            <Text style={{ color: C.muted, fontWeight: '800' }}>Mégse</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  </>;
}

/** Tiltott fiók az egész appból kizárva, lejárat után automatikusan feloldva. */
export function BanGuard() {
  const [ban, setBan] = useState<{ until: string; reason?: string } | null>(null);
  useEffect(() => {
    let alive = true;
    const check = async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user?.id;
      if (!uid) { if (alive) setBan(null); return; }
      const { data } = await supabase.from('profiles').select('banned_until,ban_reason').eq('id', uid).maybeSingle();
      if (!alive) return;
      setBan(data && isBanActive(data.banned_until) ? { until: data.banned_until, reason: data.ban_reason } : null);
    };
    void check().catch(() => undefined);
    const { data: sub } = supabase.auth.onAuthStateChange(() => { void check().catch(() => undefined); });
    const timer = setInterval(() => { void check().catch(() => undefined); }, 60000);
    return () => { alive = false; sub.subscription.unsubscribe(); clearInterval(timer); };
  }, []);
  if (!ban) return null;
  const permanent = ban.until === 'infinity';
  return <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#070512', zIndex: 9998, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
    <Ionicons name="shield-outline" size={54} color="#F43F5E" />
    <Text style={{ color: 'white', fontSize: 23, fontWeight: '900', marginTop: 16, textAlign: 'center' }}>Fiókod tiltva van</Text>
    <Text style={{ color: C.muted, marginTop: 10, textAlign: 'center', lineHeight: 21 }}>
      {permanent ? 'A tiltás végleges.' : `A tiltás eddig tart: ${new Date(ban.until).toLocaleString('hu-HU')}. Lejárat után automatikusan feloldódik.`}
      {ban.reason ? `\nOk: ${ban.reason}` : ''}
    </Text>
    <TouchableOpacity onPress={async () => { await supabase.auth.signOut(); setBan(null); }}
      style={{ marginTop: 22, paddingHorizontal: 22, paddingVertical: 13, borderRadius: 999, backgroundColor: '#7C3AED' }}>
      <Text style={{ color: 'white', fontWeight: '900' }}>Kijelentkezés</Text>
    </TouchableOpacity>
  </View>;
}
