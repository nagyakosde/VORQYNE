import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';

/**
 * VORQI natív szerződés (modules/vorqi, Expo modul neve: "Vorqi").
 * Régi buildben (ahol a natív modul még nincs benne) minden hívás
 * elegánsan null-t ad, a felület pedig tartalék állapotot mutat.
 */

export type VorqiModelState = 'no_model' | 'downloading' | 'loading' | 'ready' | 'error';
export type VorqiAvatarState = 'idle' | 'listening' | 'thinking' | 'typing' | 'speaking' | 'done';
export type VorqiVoiceMode = 'off' | 'dictation' | 'live';

export type VorqiMessage = { role: 'user' | 'assistant' | string; text: string };
export type VorqiOption = { id: string; label: string };
export type VorqiConversation = { id: string; title: string; updatedAt: number; active: boolean };
export type VorqiLanguage = { code: string; nativeName: string; englishName: string; fullUi: boolean };
export type VorqiStarterChip = { label: string; prompt: string; prefill: boolean };

export type VorqiSnapshot = {
  modelState: VorqiModelState;
  backend?: string;
  generating: boolean;
  status: string;
  language: string;
  wikipediaEnabled: boolean;
  voiceGender?: 'male' | 'female';
  avatarState: VorqiAvatarState;
  voiceMode: VorqiVoiceMode;
  voicePhase: string;
  voiceTranscript: string;
  downloadPercent: number;
  downloadedMb: number;
  modelSizeMb: number;
  metered: boolean;
  strongModelEnabled?: boolean;
  strongModelReady?: boolean;
  partialDownloadMb: number;
  messages: VorqiMessage[];
  options: VorqiOption[];
  optionsPrompt: string;
  conversations: VorqiConversation[];
  greeting: string;
  /** camelCase felületi szövegek; a hangszövegek voice_ előtaggal jönnek. */
  ui: Record<string, string>;
  languages: VorqiLanguage[];
  starterChips: VorqiStarterChip[];
  confirmDelete: boolean;
};

export type VorqiEvent =
  | { type: 'state'; state: VorqiSnapshot }
  | { type: 'dictation'; text: string; final: boolean };

type VorqiNativeModule = {
  getState(): Promise<VorqiSnapshot>;
  initialize(): Promise<VorqiSnapshot>;
  downloadModel(): Promise<VorqiSnapshot>;
  setStrongModel(enabled: boolean): Promise<VorqiSnapshot>;
  sendMessage(text: string, voice: boolean): Promise<VorqiSnapshot>;
  selectOption(optionId: string): Promise<VorqiSnapshot>;
  confirmDeleteConversation(confirmed: boolean): Promise<VorqiSnapshot>;
  newChat(): Promise<VorqiSnapshot>;
  openConversation(id: string): Promise<VorqiSnapshot>;
  deleteConversation(id: string): Promise<VorqiSnapshot>;
  deleteAllChats(): Promise<VorqiSnapshot>;
  deleteMemories(): Promise<VorqiSnapshot>;
  setLanguage(code: string): Promise<VorqiSnapshot>;
  setWikipedia(enabled: boolean): Promise<VorqiSnapshot>;
  startDictation(): Promise<VorqiSnapshot>;
  startLive(): Promise<VorqiSnapshot>;
  stopVoice(): Promise<VorqiSnapshot>;
  liveAction(): Promise<VorqiSnapshot>;
  setVoiceSettings(gender: string, pitch: number, rate: number): Promise<VorqiSnapshot>;
  previewVoice(): Promise<VorqiSnapshot>;
  setInputActive(hasText: boolean): Promise<VorqiSnapshot>;
  addListener?: (event: string, listener: (e: VorqiEvent) => void) => { remove(): void };
};

let nativeModule: VorqiNativeModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const core = require('expo-modules-core');
  nativeModule = core.requireNativeModule('Vorqi') as VorqiNativeModule;
} catch {
  nativeModule = null;
}

export const isVorqiAvailable = nativeModule !== null;

async function call(fn: (m: VorqiNativeModule) => Promise<VorqiSnapshot>): Promise<VorqiSnapshot | null> {
  if (!nativeModule) return null;
  try {
    return (await fn(nativeModule)) ?? null;
  } catch {
    return null;
  }
}

export const vorqi = {
  getState: () => call((m) => m.getState()),
  initialize: () => call((m) => m.initialize()),
  downloadModel: () => call((m) => m.downloadModel()),
  setStrongModel: (enabled: boolean) => call((m) => m.setStrongModel(enabled)),
  sendMessage: (text: string, voice = false) => call((m) => m.sendMessage(text, voice)),
  selectOption: (optionId: string) => call((m) => m.selectOption(optionId)),
  confirmDeleteConversation: (confirmed: boolean) => call((m) => m.confirmDeleteConversation(confirmed)),
  newChat: () => call((m) => m.newChat()),
  openConversation: (id: string) => call((m) => m.openConversation(id)),
  deleteConversation: (id: string) => call((m) => m.deleteConversation(id)),
  deleteAllChats: () => call((m) => m.deleteAllChats()),
  deleteMemories: () => call((m) => m.deleteMemories()),
  setLanguage: (code: string) => call((m) => m.setLanguage(code)),
  setWikipedia: (enabled: boolean) => call((m) => m.setWikipedia(enabled)),
  startDictation: () => call((m) => m.startDictation()),
  startLive: () => call((m) => m.startLive()),
  stopVoice: () => call((m) => m.stopVoice()),
  liveAction: () => call((m) => m.liveAction()),
  setVoiceSettings: (gender: 'male' | 'female', pitch: number, rate: number) =>
    call((m) => m.setVoiceSettings(gender, pitch, rate)),
  previewVoice: () => call((m) => m.previewVoice()),
  setInputActive: (hasText: boolean) => call((m) => m.setInputActive(hasText)),
};

/** Feliratkozás az onVorqiEvent eseményre; visszaadja a leiratkozó függvényt. */
export function subscribeVorqi(listener: (e: VorqiEvent) => void): () => void {
  if (!nativeModule?.addListener) return () => {};
  try {
    const sub = nativeModule.addListener('onVorqiEvent', listener);
    return () => { try { sub?.remove(); } catch { /* már leiratkozva */ } };
  } catch {
    return () => {};
  }
}

/** Magyar tartalék szövegek, ha a natív ui szótárból hiányozna egy kulcs. */
export const DEFAULT_VORQI_UI: Record<string, string> = {
  listening: 'Figyelek rád…',
  typing: 'Gépel…',
  idle: 'Itt vagyok 😊',
  done: 'Kész 😊',
  newChat: '↺ Új beszélgetés',
  chats: 'Csevegések',
  inputHint: 'Kérdezz bármit…',
  greeting: 'Szia, VORQI vagyok, a VORQYNE Segéded! Kérdezz bármit, random témában is.',
  searching: 'Utánanézek… 😊',
  deleteChatTitle: 'Beszélgetés törlése',
  deleteChatMessage: 'Töröljem ezt a beszélgetést? A letöltött AI-modell megmarad, nem kell újra letölteni.',
  deleteAllTitle: 'Összes csevegés törlése',
  deleteAllMessage: 'Töröljem az összes csevegést és a megjegyzett preferenciákat? A letöltött AI-modell megmarad.',
  delete: 'Törlés',
  cancel: 'Mégse',
  deleteAllChats: 'Összes törlése',
  clearMemories: 'Emlékek törlése',
  noChats: 'Még nincs mentett csevegés.',
  languageTitle: 'Nyelv',
  languageSearchHint: 'Nyelv keresése…',
  settings: 'Beállítások',
  generalInfoTitle: 'Általános információ',
  generalInfoSubtitle: 'Információforrások és adatvédelem',
  generalInfoText:
    'VORQI a VORQYNE-ról szóló kérdésekre a saját tudásából válaszol. Általános ismereteknél – például személyekről, helyekről vagy történelmi eseményekről – a Wikipédia nyilvánosan elérhető cikkeiből is meríthet, és ilyenkor a válasz alatt megmutatja a forrást. Internet nélkül VORQI továbbra is a telefonon tárolt tudásával segít. Fontos döntéseknél érdemes a forrást is megnyitni és ellenőrizni.\n\nAdatvédelem: kereséskor csak a kérdéshez tartozó rövid keresőkifejezés kerül elküldésre, a beszélgetési előzmény nem.\n\nHangfunkciók: a beszédfelismerést és a felolvasást a telefonod szolgáltatása végzi; a felismerő a telefon beállításaitól függően internetet is használhat.',
  wikipediaMode: 'Wikipédia-mód',
  wikipediaOn: 'be',
  wikipediaOff: 'ki',
  answerLanguageOnly: 'VORQI válasznyelve',
  infoSourceTitle: 'Információforrás',
  infoSourceSubtitle: 'Wikipédia + offline tudás',
  voiceTitle: '🎙️ VORQI hangja',
  voiceSubtitle: 'Élő csevegésben és felolvasásban',
  voiceMale: 'Férfi',
  voiceFemale: 'Női',
  voicePreview: '▶ Hangminta lejátszása',
  voiceSavedNote: 'A beállítás azonnal érvényesül és megmarad.',
  modelDownloadTitle: 'AI-modell letöltése (egyszeri)',
  modelDownloadButton: 'Letöltés Wi-Fi-n',
  loadingModel: 'AI-modell betöltése…',
  voice_dictation: 'Diktálás',
  voice_liveChat: 'Élő hangcsevegés',
  voice_listening: 'Hallgatlak…',
  voice_thinking: 'Gondolkodom…',
  voice_speaking: 'VORQI beszél…',
  voice_tapToTalk: 'Koppints és beszélj',
  voice_interrupt: 'Megszakítás',
  voice_finish: 'Befejezés',
  voice_permissionTitle: 'Mikrofonhasználat',
  voice_permissionMessage:
    'A diktáláshoz és az élő csevegéshez VORQI-nak mikrofonengedélyre van szüksége. A beszédfelismerést a telefonod szolgáltatása végzi.',
  voice_continueLabel: 'Folytatás',
  voice_permissionDenied: 'Mikrofonengedély nélkül továbbra is gépelhetsz. 😊',
};

/** ui szöveg lekérése tartalékkal (natív ui → magyar alapértelmezés → kulcs). */
export function vorqiText(snap: VorqiSnapshot | null, key: string): string {
  return snap?.ui?.[key] ?? DEFAULT_VORQI_UI[key] ?? key;
}

// ---------------------------------------------------------------------------
// Beállítások (Beállítások képernyő + lebegő ikon + Felfedezés banner)
// ---------------------------------------------------------------------------

export const VORQI_ENABLED_KEY = '@vorqyne/vorqi-enabled';
export const VORQI_FLOATING_KEY = '@vorqyne/vorqi-floating-icon';
export const VORQI_POSITION_KEY = '@vorqyne/vorqi-icon-position';
export const VORQI_HINT_SEEN_KEY = '@vorqyne/vorqi-hint-seen';
export const VORQI_SETTINGS_EVENT = 'vorqi-settings-changed';

export type VorqiSettings = { enabled: boolean; floating: boolean };

/** Alapból mindkettő bekapcsolva; csak a kifejezett 'false' kapcsol ki. */
export async function loadVorqiSettings(): Promise<VorqiSettings> {
  try {
    const [enabled, floating] = await AsyncStorage.multiGet([VORQI_ENABLED_KEY, VORQI_FLOATING_KEY]);
    return { enabled: enabled[1] !== 'false', floating: floating[1] !== 'false' };
  } catch {
    return { enabled: true, floating: true };
  }
}

export async function saveVorqiSetting(
  key: typeof VORQI_ENABLED_KEY | typeof VORQI_FLOATING_KEY,
  value: boolean,
): Promise<void> {
  try {
    await AsyncStorage.setItem(key, String(value));
  } catch {
    // A felület ettől még frissüljön az esemény alapján.
  }
  DeviceEventEmitter.emit(VORQI_SETTINGS_EVENT, { key, value });
}
