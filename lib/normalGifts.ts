export type GiftCatalogItem = { id: string; name: string; emoji?: string; coin_cost: number; rarity?: string };

// Ákos által jóváhagyott normál LIVE ajándékok. A név és az ár csak az
// ajándék képe alatt szerepelhet, a képelembe nincs beleégetve.
export const NORMAL_GIFTS: GiftCatalogItem[] = [
  { id: 'neon-rozsa', name: 'Neon Rózsa', coin_cost: 5, rarity: 'basic' },
  { id: 'csillagpor-kave', name: 'Csillagpor Kávé', coin_cost: 10, rarity: 'basic' },
  { id: 'holdfeny-lufi', name: 'Holdfény Lufi', coin_cost: 15, rarity: 'basic' },
  { id: 'szivfeny', name: 'Szívfény', coin_cost: 20, rarity: 'basic' },
  { id: 'tapsvihar', name: 'Tapsvihar', coin_cost: 25, rarity: 'basic' },
  { id: 'konfetti-agyu', name: 'Konfetti Ágyú', coin_cost: 30, rarity: 'basic' },
  { id: 'neon-mikrofon', name: 'Neon Mikrofon', coin_cost: 40, rarity: 'basic' },
  { id: 'fenykorona', name: 'Fénykorona', coin_cost: 50, rarity: 'basic' },
];

/** Normal gifts first, then the backend catalogue order; backend rows win. */
export function mergeGiftCatalogue<T extends GiftCatalogItem>(backend: T[]): (T | GiftCatalogItem)[] {
  const byId = new Map(backend.map(g => [g.id, g]));
  const normal = NORMAL_GIFTS.map(g => byId.get(g.id) ?? g);
  const rest = backend.filter(g => !NORMAL_GIFTS.some(n => n.id === g.id));
  return [...normal, ...rest];
}
