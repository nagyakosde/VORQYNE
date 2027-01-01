// Profilkeret-szinkron: egyetlen igazságforrás minden felületre
// (feed, profil, komment, LIVE). A kiválasztott keret az adatbázisban
// (profiles.frame_id) él; a helyi tároló csak tartalék saját fióknál.
// Keretváltáskor minden már felmountolt avatar azonnal frissül, nem
// marad régi keret a feedben, miközben a profil már az újat mutatja.
export const FRAME_SELECTED_KEY = '@vorqyne/frame-selected';

const cache = new Map();
const listeners = new Set();

export function getCachedFrame(userId) {
  if (!userId) return '';
  return cache.get(userId) || '';
}

// Igaz, ha ehhez a felhasználóhoz ebben a munkamenetben már érkezett
// profiles-ból feloldott keretérték (akkor is, ha az érték üres, azaz
// nincs beállított keret). A villogás-javítás ezzel dönti el, hogy az
// avatar azonnal mutatható-e, vagy betöltésig helykitöltő kell.
export function hasFrameCache(userId) {
  return !!userId && cache.has(userId);
}

export function setFrameForUser(userId, frameId) {
  const value = typeof frameId === 'string' ? frameId : '';
  if (!userId) return value;
  const previous = cache.get(userId);
  cache.set(userId, value);
  if (previous !== value) {
    for (const listener of [...listeners]) {
      try { listener(userId, value); } catch { /* egy hibás feliratkozó nem állítja meg a többit */ }
    }
  }
  return value;
}

export function subscribeFrameChanges(listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// Adatbázis-érték az elsődleges; helyi érték csak akkor számít, ha az
// adatbázisban még nincs keret (pl. régi választás, ami nem íródott fel).
export function resolveFrameId(dbFrameId, localFrameId) {
  if (typeof dbFrameId === 'string' && dbFrameId) return dbFrameId;
  return typeof localFrameId === 'string' ? localFrameId : '';
}
