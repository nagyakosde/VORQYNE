// A beépített VORQYNE Movie videók Ákos (@nagyakos, owner) feltöltéseiként
// jelennek meg minden felületen. Valódi felhasználói postok szerzőjét ez a
// katalógus nem módosítja: azok továbbra is a posts.user_id tulajdonosáéi.
export const OWNER_VIDEO_AUTHOR = '@nagyakos';

export const ownerVideos = [
  { id: 'movie-0', index: 0, title: 'CREATE · CONNECT · INSPIRE', author: OWNER_VIDEO_AUTHOR },
  { id: 'movie-1', index: 1, title: 'VORQYNE · Éjszakai város', author: OWNER_VIDEO_AUTHOR },
  { id: 'movie-2', index: 2, title: 'VORQYNE · LIVE ének', author: OWNER_VIDEO_AUTHOR },
  { id: 'movie-3', index: 3, title: 'Nem számít, honnan jössz', author: OWNER_VIDEO_AUTHOR },
] as const;

export type OwnerProfile = {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  role: string | null;
};

export function ownerVideoById(id?: string | null) {
  return ownerVideos.find(video => video.id === id) ?? null;
}

export function ownerVideoByIndex(index: number) {
  return ownerVideos[Math.min(ownerVideos.length - 1, Math.max(0, index))] ?? ownerVideos[0];
}

const normalizeSearch = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function searchOwnerVideos(query: string) {
  const term = normalizeSearch(query.trim().replace(/^@/, ''));
  if (term.length < 2) return [];
  return ownerVideos.filter(video =>
    normalizeSearch(video.title + ' ' + video.author + ' nagyakos vorqyne').includes(term),
  );
}

// Az owner profilját szerep alapján keressük, hogy a profilkép, a keret és a
// profilra navigálás akkor is Ákos valódi fiókjához tartozzon, ha a néző
// éppen egy másik felhasználóval van bejelentkezve.
export async function loadOwnerProfile(client: any): Promise<OwnerProfile | null> {
  try {
    const byRole = await client
      .from('profiles')
      .select('id,username,display_name,avatar_url,role')
      .eq('role', 'owner')
      .limit(1)
      .maybeSingle();
    if (byRole?.data?.id) return byRole.data as OwnerProfile;
    const byUsername = await client
      .from('profiles')
      .select('id,username,display_name,avatar_url,role')
      .ilike('username', 'nagyakos')
      .limit(1)
      .maybeSingle();
    return (byUsername?.data as OwnerProfile) ?? null;
  } catch {
    return null;
  }
}
