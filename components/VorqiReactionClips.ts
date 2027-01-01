/**
 * VORQI reakció-klipek regisztere (chat fejléc-avatár).
 * Minden klip ugyanabból az alapállásból indul és oda tér vissza,
 * ezért az állapotváltások keresztáttűnéssel törésmentesen illeszthetők.
 *
 * A klipek az app saját Supabase Storage tárhelyéről jönnek
 * (post-media bucket, vorqi-reactions/ mappa, nyilvános URL-ek;
 * H.264, yuv420p, néma) — Ákos döntése, 2027-01-01: a bináris
 * klipek nem a GitHub-repóba kerülnek.
 */
const VORQI_REACTION_STORAGE_BASE =
  'https://hkbebfghjctlymalgcvc.supabase.co/storage/v1/object/public/post-media/vorqi-reactions';

export const VORQI_REACTION_CLIPS: Record<string, string> = {
  enter: `${VORQI_REACTION_STORAGE_BASE}/vorqi-belepes.mp4`,
  idle: `${VORQI_REACTION_STORAGE_BASE}/vorqi-alapallas.mp4`,
  listening: `${VORQI_REACTION_STORAGE_BASE}/vorqi-figyeles.mp4`,
  responding: `${VORQI_REACTION_STORAGE_BASE}/vorqi-valaszolas.mp4`,
  yawn: `${VORQI_REACTION_STORAGE_BASE}/vorqi-asitas.mp4`,
  pingpong: `${VORQI_REACTION_STORAGE_BASE}/vorqi-pingpong.mp4`,
};

/**
 * Könyvet lapozgató klip (chat 'reading' állapot + Felfedezés-kártya).
 *
 * Ez az egy klip NEM a Storage-ból jön: a post-media bucket RLS-e a
 * klienskulccsal nem enged feltöltést (403), ezért Ákos feladatának
 * tartalék ága szerint app-assetként csomagoljuk (H.264, yuv420p,
 * néma, 720×720). A fájl középre igazított, enyhén nagyított kivágás:
 * a klip saját neon gyűrűje a kör alakú keret széléhez ér, a világos
 * külső háttér a körmaszkon kívül esik — ahogy a jóváhagyott
 * Felfedezés-előnézeten is készült (2027-01-01).
 */
export const VORQI_BOOK_CLIP_STATE = 'reading';
// eslint-disable-next-line @typescript-eslint/no-var-requires
export const VORQI_BOOK_CLIP_ASSET: number = require('../assets/vorqi/vorqi-konyv-lapozas.mp4');
