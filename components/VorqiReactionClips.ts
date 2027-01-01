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
  // IDEIGLENES: a tiszta ásítás klip újragenerálása folyamatban;
  // addig az alapállás klip megy az ásítás helyén is. Ha kész,
  // csak ez az egy sor cserélendő a vorqi-asitas.mp4 URL-re.
  yawn: `${VORQI_REACTION_STORAGE_BASE}/vorqi-alapallas.mp4`,
  pingpong: `${VORQI_REACTION_STORAGE_BASE}/vorqi-pingpong.mp4`,
};
