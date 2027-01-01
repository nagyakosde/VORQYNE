/**
 * VORQI reakció-klipek helyi gyorsítótára (chat fejléc-avatár).
 *
 * A klipek távoli (Supabase Storage) URL-ről jönnek; mobilneten az
 * első lejátszás pufferelése az animációk váltásakor fekete villanást
 * okozott (Ákos S23, 2027-01-01). Ezért az első betöltéskor minden
 * klip letöltődik a készülék gyorsítótár-könyvtárába, és a lejátszás
 * onnan megy; a váltások így nem függenek a hálózattól.
 *
 * Szabályok:
 *  - A fájlnév klipenként stabil (a távoli URL fájlneve).
 *  - Csak a hiányzó vagy üres fájl töltődik (újra) — ami kész, ahhoz
 *    nem nyúlunk.
 *  - Bármilyen hiba esetén a távoli URL marad a tartalék forrás.
 *
 * Az expo-file-system a telepített build része (az expo-image-picker
 * függősége); a legacy felület ugyanaz a használati minta, mint a
 * profile-qr.tsx-ben.
 */
import {
  VORQI_BOOK_CLIP_ASSET,
  VORQI_BOOK_CLIP_STATE,
  VORQI_REACTION_CLIPS,
} from './VorqiReactionClips';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const FS: any = require('expo-file-system/legacy');

const CACHE_DIR_NAME = 'vorqi-reactions';

/** Állapot -> helyi fájl-URI, amint a klip letöltődött. */
const cachedUris = new Map<string, string>();
let ensurePromise: Promise<void> | null = null;

function cacheFileName(remoteUrl: string): string {
  return remoteUrl.split('/').pop() ?? 'clip.mp4';
}

/**
 * A lejátszandó forrás egy állapothoz: a helyi gyorsítótáras fájl,
 * ha már letöltődött, különben a távoli URL. A könyves klip ('reading')
 * kivétel: az appba csomagolt asset a forrása, nem a Storage.
 */
export function resolveVorqiReactionClipSource(state: string): string | number {
  if (state === VORQI_BOOK_CLIP_STATE) return VORQI_BOOK_CLIP_ASSET;
  return cachedUris.get(state) ?? VORQI_REACTION_CLIPS[state];
}

async function usableFile(uri: string): Promise<boolean> {
  try {
    const info = await FS.getInfoAsync(uri);
    return Boolean(info?.exists) && (info?.size ?? 0) > 0;
  } catch {
    return false;
  }
}

/**
 * Minden klip letöltése a gyorsítótárba (hiányzó fájlonként).
 * Többszöri hívás ugyanazt a futó műveletet adja vissza; sosem dob.
 */
export function ensureVorqiReactionClipsCached(): Promise<void> {
  if (ensurePromise) return ensurePromise;
  ensurePromise = (async () => {
    try {
      const baseDir: string | null = FS.cacheDirectory || FS.documentDirectory;
      if (!baseDir) return;
      const dir = `${baseDir}${CACHE_DIR_NAME}/`;
      const dirInfo = await FS.getInfoAsync(dir).catch(() => null);
      if (!dirInfo?.exists) {
        await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => undefined);
      }
      await Promise.all(
        Object.entries(VORQI_REACTION_CLIPS).map(async ([state, url]) => {
          const target = `${dir}${cacheFileName(url)}`;
          try {
            if (await usableFile(target)) {
              cachedUris.set(state, target);
              return;
            }
            const result = await FS.downloadAsync(url, target);
            if (result?.uri && (await usableFile(result.uri))) {
              cachedUris.set(state, result.uri);
            }
          } catch {
            /* a távoli URL marad a tartalék forrás */
          }
        }),
      );
    } catch {
      /* a távoli URL-ek maradnak forrásnak */
    }
  })();
  return ensurePromise;
}
