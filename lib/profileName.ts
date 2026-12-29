// Egyetlen forrás a megjelenített @névhez: profiles.username.
// Hiányában display_name, végső esetben semleges alkotófelirat.
export function formatProfileHandle(profile?: { username?: string | null; display_name?: string | null } | null): string {
  const username = String(profile?.username || '').trim().replace(/^@/, '');
  if (username) return '@' + username;
  const displayName = String(profile?.display_name || '').trim();
  return displayName || '@VORQYNE alkotó';
}
