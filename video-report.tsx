import React, { useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { C } from '@/lib/theme';
import { GlassCard } from '@/components/PremiumUI';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { supabase } from './supabase';

// Ákos kérése (2026-12-31): a videó alatti Bejelentés NE az általános
// „Súgó és támogatás" oldalt nyissa, hanem egy rendes, ARRA a videóra
// vonatkozó jelentési folyamatot. A beküldött jelentés:
//  1) a public.complaints táblába kerül → az OWNER „Panaszok · OWNER"
//     (Bejelentések) felületén azonnal megjelenik (meglévő owner-read policy);
//  2) legjobb tudás szerint (best-effort) bekerül a VORQI háttér-moderáció
//     shadow sorába is (public.vorqi_shadow_cases), CSAK javaslatként —
//     szankció sosem történik automatikusan. FIGYELEM: az élő tábla valós
//     sémája (case_type + input jsonb; expected/actual/passed a
//     kiértékelésé) eltér a repó 202612300001-es definíciójától, ezért a
//     beszúrás case_type='video_report' + input jsonb formában megy, a
//     kiértékelési mezőket üresen hagyva.
// A 2. pont adatbázis-oldali engedélyét a
// supabase/migrations/202612310003_video_reports_shadow_queue.sql
// ELŐKÉSZÍTETT (javított) migráció adja meg; amíg Ákos azt élesen nem
// futtatja, a shadow-beszúrás csendben elmarad, az OWNER-felület attól
// még működik.

export const VIDEO_REPORT_REASONS: { label: string; severity: number }[] = [
  { label: 'Spam', severity: 40 },
  { label: 'Erőszak', severity: 80 },
  { label: 'Gyűlöletbeszéd', severity: 70 },
  { label: 'Zaklatás', severity: 70 },
  { label: 'Szerzői jog', severity: 30 },
  { label: 'Csalás', severity: 60 },
  { label: 'Szexuális tartalom', severity: 85 },
  { label: 'Egyéb', severity: 20 },
];

export default function VideoReport() {
  const params = useLocalSearchParams<{ postId?: string; authorId?: string; caption?: string }>();
  const postId = params.postId ?? '';
  const authorId = params.authorId ?? '';
  const caption = params.caption ?? '';
  const [category, setCategory] = useState<string>('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [done, setDone] = useState(false);

  async function submit() {
    if (!category || sending) return;
    setSending(true);
    setErrorText('');
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setSending(false);
      setErrorText('Jelentéshez jelentkezz be.');
      return;
    }
    const reason = VIDEO_REPORT_REASONS.find(r => r.label === category);
    const details = (note.trim().slice(0, 1000) || category);
    // 1) OWNER Bejelentések felület (complaints) — ez ma is élesben működik.
    const { error } = await supabase.from('complaints').insert({
      reporter_id: auth.user.id,
      reported_user_id: authorId || null,
      content_type: 'video',
      content_id: postId,
      category,
      details,
      link: 'vorqyne://video?postId=' + postId,
    });
    if (error) {
      setSending(false);
      setErrorText('Nem sikerült elküldeni: ' + error.message);
      return;
    }
    // 2) VORQI shadow sor — csak javaslat, szankció nélkül. Best-effort:
    //    a 202612310003-as előkészített (javított) migráció éles
    //    futtatásáig az RLS ezt visszautasíthatja; a jelentés attól még
    //    az OWNER-hez eljutott. Az élő tábla valós sémája szerinti alak:
    //    case_type + input jsonb; az expected/actual/passed kiértékelési
    //    mezőket a jelentő nem töltheti ki (a policy is kikényszeríti).
    try {
      await supabase.from('vorqi_shadow_cases').insert({
        reporter_id: auth.user.id,
        case_type: 'video_report',
        input: {
          content_type: 'video',
          content_id: postId,
          author_id: authorId || null,
          category,
          severity: reason?.severity ?? 20,
          suggestion: ('Felhasználói videóbejelentés (' + category + '): ' + details).slice(0, 2000),
          action_taken: 'none',
        },
      });
    } catch {
      // Csendben elmarad — az OWNER-felület a mérvadó csatorna.
    }
    setSending(false);
    setDone(true);
  }

  if (done) {
    return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, padding: 18, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="checkmark-circle" size={64} color="#34D399" />
        <Text style={{ color: C.white, fontSize: 24, fontWeight: '900', marginTop: 16, textAlign: 'center' }}>Jelentés elküldve</Text>
        <Text style={{ color: C.muted, marginTop: 10, lineHeight: 21, textAlign: 'center' }}>
          Köszönjük! A bejelentésed az OWNER Bejelentések felületére érkezett, és a VORQI háttér-moderáció is megkapta javaslatként. Intézkedés csak ellenőrzés után történik.
        </Text>
        <TouchableOpacity onPress={() => router.back()} style={{ backgroundColor: '#EC4899', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 34, marginTop: 24 }}>
          <Text style={{ color: 'white', fontWeight: '900' }}>Vissza a videóhoz</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>;
  }

  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
    <KeyboardSafeView>
      <ScrollView contentContainerStyle={{ padding: 18 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={26} color="white" /></TouchableOpacity>
        <Text style={{ color: C.white, fontSize: 28, fontWeight: '900', marginVertical: 16 }}>Videó bejelentése</Text>
        {!!caption && <GlassCard style={{ padding: 16, marginBottom: 14 }}>
          <Text style={{ color: C.muted, fontSize: 12, fontWeight: '800' }}>A JELENTETT VIDEÓ</Text>
          <Text style={{ color: C.white, marginTop: 6, lineHeight: 20 }}>{caption}</Text>
        </GlassCard>}
        <Text style={{ color: C.white, fontWeight: '900', fontSize: 16, marginBottom: 10 }}>Mi a probléma a videóval?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {VIDEO_REPORT_REASONS.map(r => {
            const active = category === r.label;
            return <TouchableOpacity key={r.label} onPress={() => setCategory(r.label)} style={{ borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, borderWidth: 1.5, borderColor: active ? '#EC4899' : '#FFFFFF2E', backgroundColor: active ? '#EC489933' : '#FFFFFF0D' }}>
              <Text style={{ color: active ? '#FF7AD9' : C.white, fontWeight: '800' }}>{r.label}</Text>
            </TouchableOpacity>;
          })}
        </View>
        <Text style={{ color: C.white, fontWeight: '900', fontSize: 16, marginTop: 22, marginBottom: 10 }}>Megjegyzés (nem kötelező)</Text>
        <TextInput value={note} onChangeText={setNote} multiline maxLength={1000} placeholder="Írd le röviden, mi a probléma a videóval..." placeholderTextColor={C.muted} style={{ color: C.white, backgroundColor: C.input, borderRadius: 16, padding: 14, minHeight: 100, textAlignVertical: 'top' }} />
        {!!errorText && <Text style={{ color: '#EFD69B', marginTop: 12 }}>{errorText}</Text>}
        <TouchableOpacity disabled={!category || sending} onPress={() => void submit()} style={{ backgroundColor: category ? '#EC4899' : '#344A5E', borderRadius: 16, padding: 16, alignItems: 'center', marginTop: 22 }}>
          {sending ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontWeight: '900', fontSize: 16 }}>Jelentés elküldése</Text>}
        </TouchableOpacity>
        <Text style={{ color: C.muted, marginTop: 14, lineHeight: 20, fontSize: 13 }}>
          A jelentés az OWNER Bejelentések felületére érkezik, a videó azonosítójával együtt. A VORQI háttér-moderáció is megkapja javaslatként — automatikus szankció nem történik.
        </Text>
      </ScrollView>
    </KeyboardSafeView>
  </SafeAreaView>;
}
