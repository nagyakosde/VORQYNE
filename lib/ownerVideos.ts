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

// A backend posts sor media_url értéke vorqyne://movie-0..3: ez nem
// lejátszható hálózati forrás, hanem a beépített helyi Movie asset kulcsa.
// external_key és media_url alapján is ugyanarra a helyi videóra képezünk,
// hogy a feed soha ne adjon érvénytelen sémát a natív lejátszónak.
export function ownerMovieIndexFromSource(
  externalKey?: string | null,
  mediaUrl?: string | null,
): number | null {
  const candidates = [externalKey, mediaUrl];
  for (const candidate of candidates) {
    const match = String(candidate || '').trim().match(/^(?:vorqyne:\/\/)?movie-([0-3])$/);
    if (match) return Number(match[1]);
  }
  return null;
}

export function isOwnerMoviePost(post: {
  external_key?: string | null;
  media_url?: string | null;
} | null | undefined): boolean {
  return !!post && ownerMovieIndexFromSource(post.external_key, post.media_url) !== null;
}

// Az owner backend felhasználóneve jelenleg VORQYNE, de Ákos profilja
// minden felületen egységesen @nagyakos néven jelenik meg.
export function authorDisplayName(profile: {
  username?: string | null;
  display_name?: string | null;
  role?: string | null;
} | null | undefined): string {
  if (profile?.role === 'owner') return OWNER_VIDEO_AUTHOR;
  return profile?.username ? '@' + profile.username : profile?.display_name || '@VORQYNE alkotó';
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

export type OwnerVideoVisibility = 'public' | 'followers' | 'private';
export type OwnerVideoState = (typeof ownerVideos)[number] & {
  postId: string | null;
  visibility: OwnerVideoVisibility;
  status: 'published' | 'removed' | 'draft';
  thumbnailUrl: string | null;
  backendReady: boolean;
  canView: boolean;
  canEdit: boolean;
};

export function searchEffectiveOwnerVideos(query: string, videos: OwnerVideoState[]) {
  const term = normalizeSearch(query.trim().replace(/^@/, ''));
  if (term.length < 2) return [];
  return videos.filter(video => video.canView &&
    normalizeSearch(video.title + ' ' + video.author + ' nagyakos vorqyne').includes(term),
  );
}

// A négy Movie backendben posts sor (external_key=movie-0..3), ezért Ákos
// owner fiókja ugyanazzal az RLS-sel módosíthatja/törölheti őket, mint a
// saját feltöltéseit. Más felhasználó sorát az RLS nem engedi módosítani.
export async function loadOwnerVideoStates(
  client: any,
  viewerId?: string | null,
): Promise<{ owner: OwnerProfile | null; videos: OwnerVideoState[]; backendReady: boolean }> {
  const owner = await loadOwnerProfile(client);
  const defaults = (backendReady: boolean): OwnerVideoState[] => ownerVideos.map(video => ({
    ...video,
    postId: null,
    visibility: 'public',
    status: 'published',
    thumbnailUrl: null,
    backendReady,
    canView: true,
    canEdit: !!owner && viewerId === owner.id && backendReady,
  }));
  if (!owner) return { owner, videos: defaults(false), backendReady: false };
  try {
    const { data, error } = await client
      .from('posts')
      .select('id,user_id,caption,visibility,status,thumbnail_url,external_key')
      .eq('user_id', owner.id)
      .in('external_key', ownerVideos.map(video => video.id));
    if (error) throw error;
    const rows = new Map((data ?? []).map((row: any) => [row.external_key, row]));
    if (rows.size !== ownerVideos.length) return { owner, videos: defaults(false), backendReady: false };
    let followsOwner = false;
    if (viewerId && viewerId !== owner.id) {
      const { data: relation } = await client
        .from('follows')
        .select('follower_id')
        .eq('follower_id', viewerId)
        .eq('following_id', owner.id)
        .maybeSingle();
      followsOwner = !!relation;
    }
    const videos = ownerVideos.map(video => {
      const row: any = rows.get(video.id);
      const visibility = (row.visibility || 'public') as OwnerVideoVisibility;
      const status = (row.status || 'published') as OwnerVideoState['status'];
      const isOwnerViewer = viewerId === owner.id;
      return {
        ...video,
        title: row.caption || video.title,
        postId: row.id,
        visibility,
        status,
        thumbnailUrl: row.thumbnail_url || null,
        backendReady: true,
        canView: status === 'published' && (visibility === 'public' || isOwnerViewer || (visibility === 'followers' && followsOwner)),
        canEdit: isOwnerViewer,
      } as OwnerVideoState;
    });
    return { owner, videos, backendReady: true };
  } catch {
    return { owner, videos: defaults(false), backendReady: false };
  }
}

// OTA CI újrapróba: bundle ellenőrzés.
