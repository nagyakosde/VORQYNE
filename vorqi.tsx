import {useAppTheme} from '@/lib/appTheme';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  DeviceEventEmitter,
  Linking,
  PermissionsAndroid,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { C } from '@/lib/theme';
import { KeyboardSafeView, useKeyboardHeight } from '@/components/KeyboardSafeView';
import { VorqiAvatarView, VorqiWaveView } from '@/components/VorqiAvatar';
import {
  isVorqiAvailable,
  loadVorqiSettings,
  saveVorqiSetting,
  subscribeVorqi,
  vorqi,
  vorqiText,
  VORQI_FLOATING_KEY,
  VORQI_SETTINGS_EVENT,
  type VorqiSnapshot,
} from '@/lib/vorqi';
import { vorqiGreetingReplyOptions, vorqiLocalReply, vorqiOptionReply, type VorqiOption } from '@/lib/vorqiAnswers';
import AsyncStorage from '@react-native-async-storage/async-storage';
// @ts-ignore — közös jóváhagyott tudás/célok, OWNER belső adat nélkül
import { answerFromSharedKnowledge, VORQI_SHARED_KNOWLEDGE_KEY } from '@/lib/vorqiSharedKnowledge';
// @ts-ignore — memória tisztítása nyilvános szűréshez
import { sanitizeVorqiMemory } from '@/lib/vorqiMemory';

/**
 * VORQI képernyő – a tesztapp 0.2.6 felülete a VORQYNE-ban.
 * Minden állapot a natív "Vorqi" modul Snapshotjából jön; a felület
 * csak megjelenít és hív. Minden beviteli mező + küldés gomb a
 * billentyűzet felett marad (KeyboardSafeView), a Samsung vissza gomb
 * élő módban/panelben zár, egyébként visszalép.
 */

type Panel = 'none' | 'chats' | 'settings' | 'info' | 'language';
type Confirm =
  | { kind: 'deleteChat'; id: string }
  | { kind: 'deleteAll' }
  | { kind: 'clearMemories' }
  | { kind: 'meteredDownload' }
  | null;

const URL_RE = /(https?:\/\/[^\s]+)/g;

function MessageText({ text, color }: { text: string; color: string }) {
  const parts = text.split(URL_RE);
  return (
    <Text style={{ color, fontSize: 14.5, lineHeight: 21 }}>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <Text
            key={i}
            style={{ color: '#52E5F2', textDecorationLine: 'underline' }}
            onPress={() => Linking.openURL(part).catch(() => {})}
          >
            {part}
          </Text>
        ) : (
          <Text key={i}>{part}</Text>
        ),
      )}
    </Text>
  );
}

function WaveIcon({ color = '#52E5F2' }: { color?: string }) {
  const heights = [7, 13, 18, 11, 15];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2.5, height: 20 }}>
      {heights.map((h, i) => (
        <View key={i} style={{ width: 3, height: h, borderRadius: 99, backgroundColor: color }} />
      ))}
    </View>
  );
}


export default function VorqiScreen() {
 useAppTheme();
  const [snap, setSnap] = useState<VorqiSnapshot | null>(null);
  const [input, setInput] = useState('');
  const [panel, setPanel] = useState<Panel>('none');
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [languageQuery, setLanguageQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [voiceGender, setVoiceGender] = useState<'male' | 'female'>('male');
  const [updateState, setUpdateState] = useState<'idle'|'checking'|'available'|'downloading'|'none'|'error'>('idle');
  const [updateMessage, setUpdateMessage] = useState('');
  const [floatingOn, setFloatingOn] = useState(true);
  // Lebegő VORQI kapcsoló: ugyanaz a mentett állapot, mint az app
  // Beállításokban, eseménnyel szinkronban mindkét irányban.
  useEffect(() => {
    let alive = true;
    const sync = () => { loadVorqiSettings().then((v) => { if (alive) setFloatingOn(v.floating); }).catch(() => {}); };
    sync();
    const sub = DeviceEventEmitter.addListener(VORQI_SETTINGS_EVENT, sync);
    return () => { alive = false; sub.remove(); };
  }, []);
  // Helyi, ellenőrzött válaszok (köszönés, GYIK) a natív üzenetek közé
  // fűzve, a küldéskori pozíciójukban, hogy a sorrend megmaradjon.
  const [localMessages, setLocalMessages] = useState<{ at: number; role: string; text: string }[]>([]);
  const [localOptions, setLocalOptions] = useState<VorqiOption[]>([]);
  const keyboardHeight = useKeyboardHeight();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const dictationBaseRef = useRef('');
  const inputActiveRef = useRef(false);

  const t = useCallback((key: string) => vorqiText(snap, key), [snap]);
  const apply = useCallback((next: VorqiSnapshot | null) => {
    if (next) {
      setSnap(next);
      if (next.voiceGender) setVoiceGender(next.voiceGender);
    }
  }, []);

  // Csak nyelv és férfi/női hang választható; magasság/sebesség alapérték.
  const saveVoice = useCallback(
    async (gender: 'male' | 'female') => {
      apply(await vorqi.setVoiceSettings(gender, 1, 1));
    },
    [apply],
  );

  const checkForUpdate = useCallback(async (manual = false) => {
    try {
      setUpdateState('checking');
      if (manual) setUpdateMessage('Frissítés keresése…');
      const result = await Updates.checkForUpdateAsync();
      if (result.isAvailable) {
        setUpdateState('available');
        setUpdateMessage('Új verzió elérhető! Koppints a Frissítés gombra.');
      } else {
        setUpdateState('none');
        if (manual) setUpdateMessage('Nincs új verzió, a legfrissebb fut.');
      }
    } catch {
      setUpdateState('error');
      if (manual) setUpdateMessage('Nem sikerült ellenőrizni. Próbáld újra internetkapcsolattal.');
    }
  }, []);
  const applyUpdate = useCallback(async () => {
    try {
      setUpdateState('downloading');
      setUpdateMessage('Frissítés letöltése…');
      await Updates.fetchUpdateAsync();
      setUpdateMessage('Frissítés kész, újraindul az app…');
      await Updates.reloadAsync();
    } catch {
      setUpdateState('error');
      setUpdateMessage('A frissítés letöltése nem sikerült. Próbáld újra.');
    }
  }, []);
  useEffect(() => { checkForUpdate(false); }, [checkForUpdate]);

  useEffect(() => {
    if (!isVorqiAvailable) return;
    const unsubscribe = subscribeVorqi((event) => {
      if (event.type === 'state') setSnap(event.state);
      else if (event.type === 'dictation') {
        const base = dictationBaseRef.current;
        setInput(base ? `${base.replace(/\s+$/, '')} ${event.text}`.trim() : event.text);
      }
    });
    vorqi.getState().then(apply);
    vorqi.initialize().then(apply);
    return unsubscribe;
  }, [apply]);

  const nativeMessages = snap?.messages ?? [];
  const messages = useMemo(() => {
    if (localMessages.length === 0) return nativeMessages;
    const merged: { role: string; text: string }[] = [];
    nativeMessages.forEach((message, index) => {
      localMessages.filter((local) => local.at === index).forEach((local) => merged.push(local));
      merged.push(message);
    });
    localMessages.filter((local) => local.at >= nativeMessages.length).forEach((local) => merged.push(local));
    return merged;
  }, [nativeMessages, localMessages]);
  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(timer);
  }, [messages.length, snap?.generating, snap?.options?.length]);

  // Avatár figyel/gépel állapota a beviteli mező tartalmától függ.
  useEffect(() => {
    const hasText = input.trim().length > 0;
    if (hasText !== inputActiveRef.current) {
      inputActiveRef.current = hasText;
      vorqi.setInputActive(hasText).then(apply);
    }
  }, [input, apply]);

  const live = snap?.voiceMode === 'live';

  // Samsung vissza gomb: élő mód → panel → megerősítés → visszalépés.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (confirm) { setConfirm(null); return true; }
      if (snap?.confirmDelete) { vorqi.confirmDeleteConversation(false).then(apply); return true; }
      if (live) { vorqi.stopVoice().then(apply); return true; }
      if (panel !== 'none') { setPanel(panel === 'info' ? 'settings' : 'none'); return true; }
      if (router.canGoBack()) router.back();
      else router.replace('/home' as never);
      return true;
    });
    return () => sub.remove();
  }, [confirm, live, panel, snap?.confirmDelete, apply]);

  async function ensureMicPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    try {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
        title: t('voice_permissionTitle'),
        message: t('voice_permissionMessage'),
        buttonPositive: t('voice_continueLabel'),
        buttonNegative: t('cancel'),
      });
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        setNotice(t('voice_permissionDenied'));
        return false;
      }
      return true;
    } catch {
      setNotice(t('voice_permissionDenied'));
      return false;
    }
  }

  const generating = Boolean(snap?.generating);
  const modelState = snap?.modelState ?? 'loading';
  const canSend = !generating && modelState !== 'no_model' && modelState !== 'error';

  async function send(text?: string) {
    const value = (text ?? input).trim();
    if (!value || !canSend) return;
    setInput('');
    setNotice('');
    // Köszönésre és ismert kérdésre azonnali, ellenőrzött magyar válasz
    // jár, felesleges visszakérdezés nélkül; mást a modell kap meg.
    const localReply = vorqiLocalReply(value);
    if (!localReply) {
      // Közös jóváhagyott tudás/célok: OWNER kapcsolóval szabályozható,
      // belső moderációs adat és kitalált ár nélkül, természetes válasszal.
      try {
        const enabledRaw = await AsyncStorage.getItem(VORQI_SHARED_KNOWLEDGE_KEY);
        const memRaw = await AsyncStorage.getItem('@vorqyne/vorqi-memory');
        const shared = answerFromSharedKnowledge(value, { enabled: enabledRaw !== 'off', memory: memRaw ? sanitizeVorqiMemory(JSON.parse(memRaw)) : null } as any);
        if (shared) {
          const at = nativeMessages.length;
          setLocalMessages((prev) => [...prev, { at, role: 'user', text: value }, { at, role: 'assistant', text: shared.text }]);
          setLocalOptions([]);
          return;
        }
      } catch {}
    }
    if (localReply) {
      const at = nativeMessages.length;
      setLocalMessages((prev) => [
        ...prev,
        { at, role: 'user', text: value },
        { at, role: 'assistant', text: localReply.text },
      ]);
      setLocalOptions(localReply.options ?? []);
      return;
    }
    // Köszönésre a modell válaszol természetesen; az opciók alatta maradnak.
    setLocalOptions(vorqiGreetingReplyOptions(value));
    apply(await vorqi.sendMessage(value, false));
  }

  function chooseLocalOption(option: VorqiOption) {
    const reply = vorqiOptionReply(option.id);
    if (!reply) { setLocalOptions([]); return; }
    const at = nativeMessages.length;
    setLocalMessages((prev) => [
      ...prev,
      { at, role: 'user', text: option.label },
      { at, role: 'assistant', text: reply.text },
    ]);
    setLocalOptions(reply.options ?? []);
  }

  async function startDictation() {
    if (snap?.voiceMode === 'dictation') {
      apply(await vorqi.stopVoice());
      return;
    }
    if (!(await ensureMicPermission())) return;
    dictationBaseRef.current = input;
    apply(await vorqi.startDictation());
  }

  async function startLive() {
    if (!(await ensureMicPermission())) return;
    setNotice('');
    apply(await vorqi.startLive());
  }

  const avatarStatus = useMemo(() => {
    switch (snap?.avatarState) {
      case 'listening': return t('listening');
      case 'typing': return t('typing');
      case 'speaking': return t('voice_speaking');
      case 'done': return t('done');
      default: return t('idle');
    }
  }, [snap?.avatarState, t]);

  const languages = useMemo(() => {
    const all = snap?.languages ?? [];
    const q = languageQuery.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.englishName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [snap?.languages, languageQuery]);

  if (!isVorqiAvailable) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <StatusBar barStyle="light-content" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <VorqiAvatarView state="idle" size={110} />
          <Text style={{ color: C.white, fontSize: 24, fontWeight: '900', marginTop: 18 }}>VORQI</Text>
          <Text style={{ color: C.muted, textAlign: 'center', marginTop: 10, lineHeight: 21 }}>
            VORQI ehhez az appverzióhoz még nem érhető el. Frissítsd a VORQYNE-t a legújabb verzióra, és utána itt találod. 😊
          </Text>
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/home' as never))}
            style={{ marginTop: 24, borderRadius: 999, overflow: 'hidden' }}
          >
            <LinearGradient colors={['#F5C563', '#E8B34B', '#C6932C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: 26, paddingVertical: 13 }}>
              <Text style={{ color:C.white, fontWeight: '900' }}>Vissza</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const headerButton = {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: C.glass,
    borderWidth: 1,
    borderColor: 'rgba(157,78,221,0.55)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#070914', '#0D1126', '#070914']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <KeyboardSafeView>
        {/* Fejléc */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingTop: Math.max(22, insets.top + 12) }}>
          <TouchableOpacity style={headerButton} onPress={() => setPanel('chats')} accessibilityLabel={t('chats')}>
            <Text style={{ fontSize: 19 }}>💬</Text>
          </TouchableOpacity>
          <Text style={{ flex: 1, textAlign: 'center', color: C.white, fontSize: 17, fontWeight: '900', letterSpacing: 1.2 }}>VORQI AI SEGÉD</Text>
          <TouchableOpacity style={headerButton} onPress={() => setPanel('settings')} accessibilityLabel={t('settings')}>
            <Text style={{ fontSize: 19 }}>⚙️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[headerButton, { marginLeft: 10 }]}
            onPress={() => setPanel('language')}
            accessibilityLabel={t('languageTitle')}
          >
            <Text style={{ fontSize: 19 }}>🌐</Text>
          </TouchableOpacity>
        </View>

        {/* Avatar + név + állapot */}
        <View style={{ alignItems: 'center', marginTop: keyboardHeight > 0 ? 2 : 10 }}>
          <Text style={{ color: '#9D4EDD', fontSize: 15, fontWeight: '900', letterSpacing: 3, marginBottom: 6 }}>VORQYNE</Text>
          <VorqiAvatarView state={snap?.avatarState ?? 'idle'} size={keyboardHeight > 0 ? 58 : 132} />
          <Text style={{ color: '#FF2E93', fontSize: 26, fontWeight: '900', letterSpacing: 3, marginTop: 8 }}>VORQI</Text>
          <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 2 }}>{`VORQI v2 • Alkotói asszisztens • VORQYNE ${Constants.expoConfig?.version ?? '0.4.15'}`}</Text>
          <Text style={{ color: '#22C55E', fontSize: 12, fontWeight: '800', marginTop: 3 }}>{`● Online • ${avatarStatus}`}</Text>
          <TouchableOpacity
            onPress={async () => { setInput(''); setLocalMessages([]); setLocalOptions([]); apply(await vorqi.newChat()); }}
            style={{
              marginTop: 10,
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: C.glass,
              borderWidth: 1,
              borderColor: 'rgba(82,229,242,0.45)',
            }}
          >
            <Text style={{ color: '#52E5F2', fontWeight: '800', fontSize: 13 }}>{t('newChat')}</Text>
          </TouchableOpacity>
          {snap?.status ? (
            <Text style={{ color: C.muted, fontSize: 11.5, marginTop: 8, paddingHorizontal: 24, textAlign: 'center' }}>
              {snap.status}
            </Text>
          ) : null}
        </View>

        {/* Üzenetek */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1, marginTop: 8 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 10 }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {modelState === 'no_model' || modelState === 'downloading' || modelState === 'error' ? (
            <View
              style={{
                borderRadius: 22,
                padding: 18,
                backgroundColor: C.glass,
                borderWidth: 1,
                borderColor: 'rgba(202,151,33,0.45)',
              }}
            >
              <Text style={{ color: C.white, fontWeight: '900', fontSize: 16 }}>{t('modelDownloadTitle')}</Text>
              <Text style={{ color: C.muted, marginTop: 8, lineHeight: 20, fontSize: 13.5 }}>
                {`Kb. ${Math.round(snap?.modelSizeMb || 977)} MB, egyszeri letöltés. Utána VORQI internet nélkül, a telefonodon válaszol. Wi-Fi-n érdemes letölteni.`}
              </Text>
              {(snap?.partialDownloadMb ?? 0) > 0 && modelState !== 'downloading' ? (
                <Text style={{ color: '#52E5F2', marginTop: 6, fontSize: 13 }}>
                  {`Folytatható: ${Math.round(snap?.partialDownloadMb ?? 0)} MB már letöltve.`}
                </Text>
              ) : null}
              {snap?.metered && modelState !== 'downloading' ? (
                <Text style={{ color: '#FFC857', marginTop: 6, fontSize: 13, lineHeight: 19 }}>
                  ⚠️ Most mobilneten vagy – a letöltés a mobiladat-keretedet fogyasztja.
                </Text>
              ) : null}
              {modelState === 'downloading' ? (
                <View style={{ marginTop: 14 }}>
                  <View style={{ height: 10, borderRadius: 99, backgroundColor: '#1A2D3D', overflow: 'hidden' }}>
                    <LinearGradient
                      colors={['#CA9721', '#52E5F2']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{ height: '100%', width: `${Math.min(100, Math.max(0, snap?.downloadPercent ?? 0))}%` }}
                    />
                  </View>
                  <Text style={{ color: C.muted, marginTop: 8, fontSize: 12.5 }}>
                    {`${Math.round(snap?.downloadPercent ?? 0)}% · ${Math.round(snap?.downloadedMb ?? 0)} / ${Math.round(snap?.modelSizeMb || 977)} MB`}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={{ marginTop: 14, borderRadius: 999, overflow: 'hidden', alignSelf: 'flex-start' }}
                  onPress={async () => {
                    if (snap?.metered) setConfirm({ kind: 'meteredDownload' });
                    else apply(await vorqi.downloadModel());
                  }}
                >
                  <LinearGradient colors={['#F5C563', '#E8B34B', '#C6932C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: 22, paddingVertical: 12 }}>
                    <Text style={{ color:C.white, fontWeight: '900' }}>
                      {modelState === 'error' ? 'Újrapróbálom' : t('modelDownloadButton')}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          ) : null}

          {modelState === 'loading' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <ActivityIndicator color="#CA9721" />
              <Text style={{ color: C.muted, fontSize: 13 }}>{t('loadingModel')}</Text>
            </View>
          ) : null}

          {messages.length === 0 ? (
            <View
              style={{
                alignSelf: 'flex-start',
                maxWidth: '88%',
                borderRadius: 20,
                borderBottomLeftRadius: 6,
                paddingHorizontal: 15,
                paddingVertical: 11,
                backgroundColor: C.glass,
                borderWidth: 1,
                borderColor: 'rgba(157,78,221,0.65)',
              }}
            >
              <MessageText text={snap?.greeting || t('greeting')} color={C.white} />
            </View>
          ) : null}

          {messages.map((message, i) =>
            message.role === 'user' ? (
              <LinearGradient
                key={i}
                colors={['#3A2A10', '#241A08', '#171106']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  alignSelf: 'flex-end',
                  borderWidth: 1,
                  borderColor: '#F5C563',
                  maxWidth: '85%',
                  borderRadius: 20,
                  borderBottomRightRadius: 6,
                  paddingHorizontal: 15,
                  paddingVertical: 11,
                }}
              >
                <MessageText text={message.text} color="#FFFFFF" />
              </LinearGradient>
            ) : (
              <View
                key={i}
                style={{
                  alignSelf: 'flex-start',
                  maxWidth: '88%',
                  borderRadius: 20,
                  borderBottomLeftRadius: 6,
                  paddingHorizontal: 15,
                  paddingVertical: 11,
                  backgroundColor: C.glass,
                  borderWidth: 1,
                  borderColor: 'rgba(157,78,221,0.65)',
                }}
              >
                <MessageText text={message.text} color={C.white} />
              </View>
            ),
          )}

          {generating ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ActivityIndicator color="#52E5F2" size="small" />
              <Text style={{ color: C.muted, fontSize: 12.5 }}>{t('typing')}</Text>
            </View>
          ) : null}

          {(snap?.options?.length ?? 0) > 0 ? (
            <View>
              {snap?.optionsPrompt ? (
                <Text style={{ color: C.white, fontSize: 14, lineHeight: 20, marginBottom: 8 }}>{snap.optionsPrompt}</Text>
              ) : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {snap?.options.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    disabled={generating}
                    onPress={async () => apply(await vorqi.selectOption(option.id))}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 9,
                      borderRadius: 999,
                      backgroundColor: C.panel2,
                      borderWidth: 1,
                      borderColor: 'rgba(0,229,255,0.65)',
                      opacity: generating ? 0.5 : 1,
                    }}
                  >
                    <Text style={{ color: C.white, fontWeight: '800', fontSize: 13 }}>{option.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}

          {localOptions.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {localOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => chooseLocalOption(option)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: 999,
                    backgroundColor: C.panel2,
                    borderWidth: 1,
                    borderColor: 'rgba(0,229,255,0.65)',
                  }}
                >
                  <Text style={{ color: C.white, fontWeight: '800', fontSize: 13 }}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </ScrollView>

        {/* Starter chipek (billentyűzetnél rejtve) */}
        {keyboardHeight === 0 ? (<View><Text style={{ color: C.muted, fontSize: 12, paddingHorizontal: 16, marginBottom: 6 }}>Gyors parancsok:</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>{[['💡 Trend ötletek','Milyen videótrend pörög most a közösségben? Adj 3 ötletet!'],['⚙️ Moderáció','Hogyan működik a moderáció a VORQYNE-on?'],['📊 Statisztika','Milyen statisztikákat tudsz mutatni a VORQYNE-ról?'],['🛍️ Webshop','Mutasd a VORQYNE Webshop kínálatát!']].map(([label,prompt]) => (<TouchableOpacity key={label} disabled={!canSend} onPress={() => send(prompt)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(20,24,48,0.72)', borderWidth: 1, borderColor: 'rgba(0,229,255,0.65)', opacity: canSend ? 1 : 0.5 }}><Text style={{ color: C.white, fontWeight: '800', fontSize: 13 }}>{label}</Text></TouchableOpacity>))}</View></View>) : null}
        {false ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
            {snap?.starterChips.map((chip) => (
              <TouchableOpacity
                key={chip.label}
                disabled={!canSend && !chip.prefill}
                onPress={() => (chip.prefill ? setInput(chip.prompt) : send(chip.prompt))}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 999,
                  backgroundColor: C.glass,
                  borderWidth: 1,
                  borderColor: 'rgba(157,78,221,0.7)',
                }}
              >
                <Text style={{ color: C.white, fontWeight: '700', fontSize: 13 }}>{chip.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {notice ? (
          <Text style={{ color: '#FFC857', fontSize: 12.5, paddingHorizontal: 18, paddingBottom: 6 }}>{notice}</Text>
        ) : null}
        {snap?.voiceMode === 'dictation' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingBottom: 6 }}>
            <VorqiWaveView phase="listening" compact />
            <Text style={{ color: '#52E5F2', fontSize: 12.5, fontWeight: '700' }}>{t('voice_listening')}</Text>
          </View>
        ) : null}

        {/* Beviteli sáv – mindig a billentyűzet felett */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 8,
            paddingHorizontal: 12,
            paddingTop: 8,
            // Samsung rendszer-gombsor fölé emeljük: safe-area bottom
            // inset + térköz; billentyűzetnél a KeyboardSafeView emel.
            paddingBottom: Math.max(14, insets.bottom + 10),
            backgroundColor: C.input,
            borderTopWidth: 1,
            borderTopColor: 'rgba(56,121,178,0.25)',
          }}
        >
          <TouchableOpacity
            style={[headerButton, { width: 46, height: 46 }]}
            onPress={startLive}
            accessibilityLabel={t('voice_liveChat')}
          >
            <WaveIcon />
          </TouchableOpacity>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={'Kérdezz a VORQI-tól...'}
            placeholderTextColor={C.muted}
            editable={!generating}
            multiline
            style={{
              flex: 1,
              minHeight: 46,
              maxHeight: 120,
              borderRadius: 23,
              paddingHorizontal: 16,
              paddingVertical: 12,
              color: C.white,
              fontSize: 15,
              backgroundColor: C.glass,
              borderWidth: 1,
              borderColor: 'rgba(157,78,221,0.55)',
              opacity: generating ? 0.55 : 1,
            }}
          />
          <TouchableOpacity
            style={[
              headerButton,
              { width: 46, height: 46 },
              snap?.voiceMode === 'dictation' ? { borderColor: '#CA9721', backgroundColor: 'rgba(202,151,33,0.22)' } : null,
            ]}
            onPress={startDictation}
            accessibilityLabel={t('voice_dictation')}
          >
            <Text style={{ fontSize: 19 }}>🎙️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={!canSend || input.trim().length === 0}
            onPress={() => send()}
            accessibilityLabel="Küldés"
            style={{ borderRadius: 999, overflow: 'hidden', opacity: !canSend || input.trim().length === 0 ? 0.45 : 1 }}
          >
            <LinearGradient
              colors={['#00E5FF', '#9D4EDD', '#FF2E93']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color:C.white, fontSize: 20, fontWeight: '900' }}>↑</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardSafeView>

      {panel !== 'none' ? renderPanel() : null}
      {live ? renderLive() : null}
      {confirm || snap?.confirmDelete ? renderConfirm() : null}
    </SafeAreaView>
  );

  function renderPanel() {
    const titles: Record<Exclude<Panel, 'none'>, string> = {
      chats: `💬 ${t('chats')}`,
      settings: `⚙️ ${t('settings')}`,
      info: t('generalInfoTitle'),
      language: `🌐 ${t('languageTitle')}`,
    };
    return (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(3,3,10,0.72)', zIndex: 40 }}>
        <KeyboardSafeView>
          <SafeAreaView style={{ flex: 1 }}>
            <View
              style={{
                flex: 1,
                marginTop: 54,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                backgroundColor: C.panel,
                borderWidth: 1,
                borderColor: 'rgba(157,78,221,0.55)',
                paddingHorizontal: 18,
                paddingTop: 16,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ flex: 1, color: C.white, fontSize: 18, fontWeight: '900' }}>
                  {titles[panel as Exclude<Panel, 'none'>]}
                </Text>
                <TouchableOpacity
                  onPress={() => setPanel(panel === 'info' ? 'settings' : 'none')}
                  accessibilityLabel="Bezárás"
                  style={{
                    width: 38, height: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: C.glass, borderWidth: 1, borderColor: 'rgba(157,78,221,0.55)',
                  }}
                >
                  <Text style={{ color: C.white, fontWeight: '900' }}>✕</Text>
                </TouchableOpacity>
              </View>
              {panel === 'chats' ? renderChats() : null}
              {panel === 'settings' ? renderSettings() : null}
              {panel === 'info' ? (
                <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
                  <Text style={{ color: C.muted, fontSize: 13, marginBottom: 10 }}>{t('generalInfoSubtitle')}</Text>
                  <Text style={{ color: C.white, fontSize: 14.5, lineHeight: 22 }}>{t('generalInfoText')}</Text>
                </ScrollView>
              ) : null}
              {panel === 'language' ? renderLanguages() : null}
            </View>
          </SafeAreaView>
        </KeyboardSafeView>
      </View>
    );
  }

  function renderChats() {
    const conversations = snap?.conversations ?? [];
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity
          onPress={async () => { setPanel('none'); setInput(''); setLocalMessages([]); apply(await vorqi.newChat()); }}
          style={{ borderRadius: 999, overflow: 'hidden', alignSelf: 'flex-start', marginBottom: 14 }}
        >
          <LinearGradient colors={['#F5C563', '#E8B34B', '#C6932C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingHorizontal: 20, paddingVertical: 11 }}>
            <Text style={{ color:C.white, fontWeight: '900' }}>{t('newChat')}</Text>
          </LinearGradient>
        </TouchableOpacity>
        {conversations.length === 0 ? (
          <Text style={{ color: C.muted, fontSize: 14 }}>{t('noChats')}</Text>
        ) : (
          conversations.map((conversation) => (
            <View
              key={conversation.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                padding: 14,
                marginBottom: 9,
                borderRadius: 18,
                backgroundColor: conversation.active ? C.panel2 : C.glass,
                borderWidth: 1,
                borderColor: conversation.active ? 'rgba(82,229,242,0.55)' : 'rgba(56,121,178,0.25)',
              }}
            >
              <TouchableOpacity
                style={{ flex: 1 }}
                onPress={async () => { setPanel('none'); setLocalMessages([]); apply(await vorqi.openConversation(conversation.id)); }}
              >
                <Text style={{ color: C.white, fontWeight: '800', fontSize: 14.5 }} numberOfLines={2}>
                  {conversation.title || t('chats')}
                </Text>
                {conversation.updatedAt ? (
                  <Text style={{ color: C.muted, fontSize: 11.5, marginTop: 3 }}>
                    {new Date(conversation.updatedAt).toLocaleString()}
                  </Text>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setConfirm({ kind: 'deleteChat', id: conversation.id })}
                accessibilityLabel={t('delete')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={{ fontSize: 18 }}>🗑️</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
        <View style={{ height: 1, backgroundColor: 'rgba(56,121,178,0.25)', marginVertical: 16 }} />
        <TouchableOpacity onPress={() => setConfirm({ kind: 'clearMemories' })} style={{ paddingVertical: 10 }}>
          <Text style={{ color: '#FFC857', fontWeight: '800', fontSize: 14.5 }}>🧠 {t('clearMemories')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setConfirm({ kind: 'deleteAll' })} style={{ paddingVertical: 10 }}>
          <Text style={{ color: '#FF6B88', fontWeight: '800', fontSize: 14.5 }}>🗑️ {t('deleteAllChats')}</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  function renderSettings() {
    const strongOn = !!snap?.strongModelEnabled;
    const strongDownloaded = !!snap?.strongModelReady;
    const strongLocked = strongDownloaded && strongOn;
    return (
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View
          style={{
            padding: 16, borderRadius: 18, marginBottom: 10,
            backgroundColor: C.glass, borderWidth: 1,
            borderColor: floatingOn ? 'rgba(202,151,33,0.7)' : 'rgba(56,121,178,0.25)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>✨ Lebegő VORQI</Text>
              <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>
                Kis lebegő AI ikon belépés után. Kezdőképernyőn sosem jelenik meg.
              </Text>
              <Text style={{ color: floatingOn ? '#CA9721' : C.muted, fontWeight: '900', fontSize: 12.5, marginTop: 6 }}>
                {floatingOn ? 'Bekapcsolva' : 'Kikapcsolva'}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityLabel="Lebegő VORQI kapcsoló"
              accessibilityState={{ checked: floatingOn }}
              onPress={async () => { const next = !floatingOn; setFloatingOn(next); await saveVorqiSetting(VORQI_FLOATING_KEY, next); }}
              style={{
                width: 58, height: 34, borderRadius: 999, padding: 3,
                justifyContent: 'center',
                backgroundColor: floatingOn ? '#F5C563' : 'rgba(52,74,94,0.65)',
              }}
            >
              <View style={{
                width: 28, height: 28, borderRadius: 999, backgroundColor: '#FFFFFF',
                alignSelf: floatingOn ? 'flex-end' : 'flex-start',
              }} />
            </TouchableOpacity>
          </View>
        </View>
        <View
          style={{
            padding: 16, borderRadius: 18, marginBottom: 10,
            backgroundColor: C.glass, borderWidth: 1,
            borderColor: strongOn ? 'rgba(202,151,33,0.7)' : 'rgba(82,229,242,0.45)',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>🚀 Erősebb VORQI</Text>
              <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>
                Jobb válaszok, kb. 2,2 GB letöltés Wi-Fi-n; a megszokott modell tartalék marad.
              </Text>
              <Text style={{ color: strongOn ? '#CA9721' : C.muted, fontWeight: '900', fontSize: 12.5, marginTop: 6 }}>
                {strongDownloaded ? (strongOn ? 'Bekapcsolva · erősebb modell már letöltve ezen a készüléken' : 'Erősebb modell már letöltve ezen a készüléken') : strongOn ? 'Bekapcsolva · letöltés Wi-Fi-n indul' : 'Kikapcsolva'}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityLabel="Erősebb VORQI kapcsoló"
              accessibilityState={{ disabled: strongLocked, checked: strongOn }}
              disabled={strongLocked}
              onPress={async () => { if (!strongLocked) apply(await vorqi.setStrongModel(!strongOn)); }}
              style={{
                width: 58, height: 34, borderRadius: 999, padding: 3,
                justifyContent: 'center', opacity: strongLocked ? 0.45 : 1,
                backgroundColor: strongLocked ? 'rgba(120,120,135,0.55)' : strongOn ? '#F5C563' : 'rgba(52,74,94,0.65)',
              }}
            >
              <View style={{
                width: 28, height: 28, borderRadius: 999, backgroundColor: strongLocked ? '#C9C9D1' : '#FFFFFF',
                alignSelf: strongOn ? 'flex-end' : 'flex-start',
              }} />
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setPanel('info')}
          style={{
            padding: 16, borderRadius: 18, marginBottom: 10,
            backgroundColor: C.glass, borderWidth: 1, borderColor: 'rgba(56,121,178,0.25)',
          }}
        >
          <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>{t('generalInfoTitle')}</Text>
          <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>{t('generalInfoSubtitle')}</Text>
        </TouchableOpacity>
        <View
          style={{
            padding: 16, borderRadius: 18, marginBottom: 10,
            backgroundColor: C.glass, borderWidth: 1, borderColor: 'rgba(56,121,178,0.25)',
          }}
        >
          <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>{t('infoSourceTitle')}</Text>
          <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>
            {t('infoSourceSubtitle')}
          </Text>
        </View>
        <View
          style={{
            padding: 16, borderRadius: 18, marginBottom: 10,
            backgroundColor: C.glass, borderWidth: 1,
            borderColor: 'rgba(82,229,242,0.45)',
          }}
        >
          <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>{t('voiceTitle')}</Text>
          <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>
            {t('voiceSubtitle')}
          </Text>
          <View style={{
            flexDirection: 'row', marginTop: 14, borderRadius: 999, padding: 4,
            backgroundColor: 'rgba(52,74,94,0.65)',
          }}>
            {([
              { id: 'male' as const, label: t('voiceMale') },
              { id: 'female' as const, label: t('voiceFemale') },
            ]).map((option) => {
              const selected = voiceGender === option.id;
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => {
                    setVoiceGender(option.id);
                    saveVoice(option.id);
                  }}
                  style={{
                    flex: 1, borderRadius: 999, paddingVertical: 10,
                    alignItems: 'center',
                    backgroundColor: selected ? '#141830' : 'transparent',
                  }}
                >
                  <Text style={{
                    color: selected ? '#FFFFFF' : C.muted,
                    fontWeight: '900', fontSize: 14.5,
                  }}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            onPress={async () => {
              await saveVoice(voiceGender);
              apply(await vorqi.previewVoice());
            }}
            style={{ borderRadius: 999, overflow: 'hidden', marginTop: 18 }}
          >
            <LinearGradient
              colors={['#F5C563', '#E8B34B', '#C6932C']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={{ paddingVertical: 13, alignItems: 'center' }}
            >
              <Text style={{ color:C.white, fontWeight: '900', fontSize: 14.5 }}>
                {t('voicePreview')}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
          <Text style={{ color: C.muted, fontSize: 11.5, marginTop: 10 }}>
            {t('voiceSavedNote')}
          </Text>
        </View>
        <View style={{ padding: 16, borderRadius: 18, marginBottom: 10, backgroundColor: C.glass, borderWidth: 1, borderColor: updateState === 'available' ? 'rgba(202,151,33,0.7)' : 'rgba(82,229,242,0.45)' }}>
          <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>🔄 Frissítés</Text>
          <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>{`Jelenlegi verzió: VORQYNE ${Constants.expoConfig?.version ?? ''}`}</Text>
          {updateState === 'available' ? <Text style={{ color: '#CA9721', fontWeight: '900', fontSize: 13.5, marginTop: 8 }}>✨ Új verzió elérhető!</Text> : null}
          {updateMessage ? <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 6 }}>{updateMessage}</Text> : null}
          <TouchableOpacity disabled={updateState === 'checking' || updateState === 'downloading'} onPress={() => updateState === 'available' ? applyUpdate() : checkForUpdate(true)} style={{ borderRadius: 999, overflow: 'hidden', marginTop: 14, opacity: updateState === 'checking' || updateState === 'downloading' ? 0.6 : 1 }}>
            <LinearGradient colors={['#F5C563', '#E8B34B', '#C6932C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ paddingVertical: 13, alignItems: 'center' }}>
              <Text style={{ color:C.white, fontWeight: '900', fontSize: 14.5 }}>{updateState === 'available' ? 'Frissítés most' : updateState === 'checking' ? 'Keresés…' : updateState === 'downloading' ? 'Letöltés…' : 'Frissítés keresése'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          onPress={() => setPanel('language')}
          style={{
            padding: 16, borderRadius: 18,
            backgroundColor: C.glass, borderWidth: 1, borderColor: 'rgba(56,121,178,0.25)',
          }}
        >
          <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>🌐 {t('languageTitle')}</Text>
          <Text style={{ color: C.muted, fontSize: 12.5, marginTop: 3 }}>
            {snap?.languages.find((l) => l.code === snap.language)?.nativeName ?? snap?.language ?? ''}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  function renderLanguages() {
    return (
      <View style={{ flex: 1 }}>
        <TextInput
          value={languageQuery}
          onChangeText={setLanguageQuery}
          placeholder={t('languageSearchHint')}
          placeholderTextColor={C.muted}
          style={{
            minHeight: 48, borderRadius: 24, paddingHorizontal: 16, color: C.white, fontSize: 15,
            backgroundColor: C.glass, borderWidth: 1, borderColor: 'rgba(157,78,221,0.55)',
            marginBottom: 12,
          }}
        />
        <ScrollView contentContainerStyle={{ paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
          {languages.map((language) => {
            const selected = language.code === snap?.language;
            return (
              <TouchableOpacity
                key={language.code}
                onPress={async () => { setPanel('none'); setLanguageQuery(''); apply(await vorqi.setLanguage(language.code)); }}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, marginBottom: 8, borderRadius: 18,
                  backgroundColor: selected ? C.panel2 : C.glass,
                  borderWidth: 1, borderColor: selected ? 'rgba(82,229,242,0.55)' : 'rgba(56,121,178,0.25)',
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.white, fontWeight: '800', fontSize: 15 }}>{language.nativeName}</Text>
                  <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>
                    {language.englishName}
                    {language.fullUi ? '' : ` · ${t('answerLanguageOnly')}`}
                  </Text>
                </View>
                {selected ? <Text style={{ color: '#52E5F2', fontWeight: '900', fontSize: 17 }}>✓</Text> : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  function renderLive() {
    const phase = (snap?.voicePhase ?? 'idle').toLowerCase();
    const statusText =
      phase === 'listening' ? t('voice_listening')
      : phase === 'thinking' ? t('voice_thinking')
      : phase === 'speaking' ? t('voice_speaking')
      : phase === 'error' || phase === 'permission_denied' ? t('voice_permissionDenied')
      : t('voice_tapToTalk');
    const interruptible = phase === 'speaking' || phase === 'thinking';
    return (
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50 }}>
        <LinearGradient colors={['#0F1B25', '#050610', '#081232']} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        <SafeAreaView style={{ flex: 1, alignItems: 'center', paddingHorizontal: 26 }}>
          <Text style={{ color: C.muted, fontWeight: '800', fontSize: 13, letterSpacing: 1.5, marginTop: 26 }}>
            {t('voice_liveChat').toUpperCase()}
          </Text>
          <View style={{ marginTop: 34 }}>
            <VorqiAvatarView state={snap?.avatarState ?? 'listening'} size={190} />
          </View>
          <Text style={{ color: C.white, fontSize: 26, fontWeight: '900', letterSpacing: 3, marginTop: 18 }}>VORQI</Text>
          <Text style={{ color: '#52E5F2', fontSize: 16, fontWeight: '800', marginTop: 8 }}>{statusText}</Text>
          <VorqiWaveView phase={phase} style={{ marginTop: 18 }} />
          <ScrollView style={{ flex: 1, alignSelf: 'stretch', marginTop: 14 }} contentContainerStyle={{ paddingBottom: 10 }}>
            {snap?.voiceTranscript ? (
              <Text style={{ color: C.white, fontSize: 16, lineHeight: 24, textAlign: 'center' }}>
                {snap.voiceTranscript}
              </Text>
            ) : null}
          </ScrollView>
          <TouchableOpacity
            onPress={async () => apply(await vorqi.liveAction())}
            style={{
              paddingHorizontal: 30, paddingVertical: 15, borderRadius: 999,
              backgroundColor: C.glass, borderWidth: 1.5,
              borderColor: interruptible ? 'rgba(202,151,33,0.7)' : 'rgba(82,229,242,0.7)',
            }}
          >
            <Text style={{ color: C.white, fontWeight: '900', fontSize: 15 }}>
              {interruptible ? `⏸ ${t('voice_interrupt')}` : `🎙️ ${t('voice_tapToTalk')}`}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={async () => apply(await vorqi.stopVoice())}
            accessibilityLabel={t('voice_finish')}
            style={{
              marginTop: 18, marginBottom: Platform.OS === 'ios' ? 18 : 34,
              paddingHorizontal: 34, paddingVertical: 16, borderRadius: 999,
              backgroundColor: '#E11D48',
              shadowColor: '#E11D48', shadowOpacity: 0.55, shadowRadius: 14, elevation: 8,
            }}
          >
            <Text style={{ color:C.white, fontWeight: '900', fontSize: 16 }}>⏹ {t('voice_finish')}</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    );
  }

  function renderConfirm() {
    const nativeDelete = Boolean(snap?.confirmDelete) && !confirm;
    const title = nativeDelete || confirm?.kind === 'deleteChat'
      ? t('deleteChatTitle')
      : confirm?.kind === 'deleteAll'
        ? t('deleteAllTitle')
        : confirm?.kind === 'clearMemories'
          ? t('clearMemories')
          : t('modelDownloadTitle');
    const message = nativeDelete || confirm?.kind === 'deleteChat'
      ? t('deleteChatMessage')
      : confirm?.kind === 'deleteAll'
        ? t('deleteAllMessage')
        : confirm?.kind === 'clearMemories'
          ? 'Töröljem a megjegyzett preferenciákat és emlékeket? A csevegések megmaradnak.'
          : `Mobilneten vagy. A kb. ${Math.round(snap?.modelSizeMb || 977)} MB-os letöltés a mobiladat-keretedet fogyasztja. Biztosan letöltöd most, Wi-Fi nélkül?`;
    const destructive = confirm?.kind !== 'meteredDownload';
    async function onConfirm() {
      const current = confirm;
      setConfirm(null);
      if (nativeDelete) apply(await vorqi.confirmDeleteConversation(true));
      else if (current?.kind === 'deleteChat') apply(await vorqi.deleteConversation(current.id));
      else if (current?.kind === 'deleteAll') apply(await vorqi.deleteAllChats());
      else if (current?.kind === 'clearMemories') apply(await vorqi.deleteMemories());
      else if (current?.kind === 'meteredDownload') apply(await vorqi.downloadModel());
    }
    async function onCancel() {
      setConfirm(null);
      if (nativeDelete) apply(await vorqi.confirmDeleteConversation(false));
    }
    return (
      <View
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 70,
          backgroundColor: 'rgba(3,3,10,0.78)', alignItems: 'center', justifyContent: 'center', padding: 26,
        }}
      >
        <View
          style={{
            alignSelf: 'stretch', borderRadius: 26, padding: 22,
            backgroundColor:C.panel2, borderWidth: 1, borderColor: 'rgba(157,78,221,0.7)',
          }}
        >
          <Text style={{ color: C.white, fontSize: 18, fontWeight: '900' }}>{title}</Text>
          <Text style={{ color: C.muted, fontSize: 14, lineHeight: 21, marginTop: 10 }}>{message}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
            <TouchableOpacity
              onPress={onCancel}
              style={{
                flex: 1, paddingVertical: 13, borderRadius: 999, alignItems: 'center',
                backgroundColor: C.glass, borderWidth: 1, borderColor: 'rgba(56,121,178,0.4)',
              }}
            >
              <Text style={{ color: C.white, fontWeight: '800' }}>{t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onConfirm}
              style={{
                flex: 1, paddingVertical: 13, borderRadius: 999, alignItems: 'center',
                backgroundColor: destructive ? '#E11D48' : '#141830',
              }}
            >
              <Text style={{ color: 'white', fontWeight: '900' }}>
                {confirm?.kind === 'meteredDownload' ? t('voice_continueLabel') : t('delete')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }
}
