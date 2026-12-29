// Egyetlen forrás a megjelenített @névhez: profiles.username.
// Hiányában display_name, végső esetben semleges alkotófelirat.
export function formatProfileHandle(profile?: { username?: string | null; display_name?: string | null } | null): string {
  const username = String(profile?.username || '').trim().replace(/^@/, '');
  if (username) return '@' + username;
  const displayName = String(profile?.display_name || '').trim();
  return displayName || '@VORQYNE alkotó';
}

// Utánzás elleni védelem: nem-owner nem vehet fel OWNER / korona /
// VORQYNE-utánzó felhasználónevet vagy becenevet.
export function reservedProfileNameError(
  username?: string | null,
  displayName?: string | null,
  role?: string | null,
): string | null {
  if (role === 'owner') return null;
  const raw = `${username || ''} ${displayName || ''}`;
  if (/[♛♔👑]/.test(raw)) return 'Korona jelzést csak az OWNER használhat.';
  const normalized = raw
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
    .replace(/[^a-z]/g, '');
  if (normalized.includes('owner')) return 'Az OWNER nevet csak az OWNER használhatja.';
  if (normalized.includes('vorqyne') || normalized.includes('vorqi')) return 'A VORQYNE nevet csak az OWNER használhatja.';
  return null;
}

// Ellenőrzött fiók: meglévő verified/is_verified mező, illetve az OWNER
// (a meglévő felületek eddig is ellenőrzöttként kezelték az ownert).
// Külön profiles.verified oszlop jelenleg nincs; backend migráció nélkül
// a mező megléte esetén ez a segéd automatikusan felismeri.
export function isVerifiedProfile(profile?: { verified?: boolean | null; is_verified?: boolean | null; role?: string | null } | null): boolean {
  return profile?.verified === true || profile?.is_verified === true || profile?.role === 'owner';
}
