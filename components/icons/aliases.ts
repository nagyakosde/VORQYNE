// Régi Ionicons-nevek -> registry-nevek. Csak névtérkép, geometria nincs benne.
const aliasMap: Record<string, string> = {
  'chatbubble-ellipses': 'comment', chatbubbles: 'comment', create: 'edit',
  notifications: 'bell', 'mail-unread': 'mail', 'share-social': 'share',
  'shield-checkmark': 'shield', 'person-circle': 'profile', 'person-add': 'people',
  'musical-notes': 'music', 'stats-chart': 'stats', 'bar-chart': 'stats',
  analytics: 'stats', 'document-text': 'document', 'folder-open': 'folder',
  'information-circle': 'information', 'ellipsis-horizontal': 'ellipsis',
  'radio-button-on': 'checkmark', 'radio-button-off': 'square',
  'arrow-up-right-box': 'share', 'arrow-forward-circle': 'chevron-forward',
  'checkmark-done': 'checkmark', 'add-circle': 'plus', film: 'play',
  'play-circle': 'play', images: 'image', 'volume-high': 'volume',
};

export function normalizeIconName(name: string): string {
  const n = name.replace(/-outline$/, '').replace(/-circle$/, '');
  return aliasMap[n] || n;
}
