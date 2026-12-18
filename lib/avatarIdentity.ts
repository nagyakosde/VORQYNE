// Ákos kérése: csak az owner (@nagyakos) fiók avatarja a szárnyas V logó
// mindenhol; minden más felhasználónál a saját feltöltött profilkép látszik.
// A feltöltött fotó ettől még megmarad az adatbázisban, nem töröljük.
export function isOwnerAccount(role?: string | null, username?: string | null): boolean {
  return role === 'owner' || String(username || '').replace(/^@/, '').toLowerCase() === 'nagyakos';
}

export function displayAvatarUri(profile?: {
  role?: string | null;
  username?: string | null;
  avatar_url?: string | null;
} | null): string | null {
  if (!profile || isOwnerAccount(profile.role, profile.username)) return null;
  return profile.avatar_url || null;
}
