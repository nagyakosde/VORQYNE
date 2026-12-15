/** Pure helpers for LIVE multi-gift combos. All balance changes remain server-authoritative. */
export const GIFT_COMBO_OPTIONS = [1, 3, 5] as const;
export type GiftComboQuantity = typeof GIFT_COMBO_OPTIONS[number];

export function getGiftComboCost(unitCost: number, quantity: number): number {
  if (!Number.isFinite(unitCost) || unitCost < 0) return 0;
  if (!GIFT_COMBO_OPTIONS.includes(quantity as GiftComboQuantity)) return 0;
  return Math.round(unitCost) * quantity;
}

export function canAffordGiftCombo(balance: number | null, unitCost: number, quantity: number, unlimited = false): boolean {
  if (unlimited) return getGiftComboCost(unitCost, quantity) > 0;
  if (balance === null || !Number.isFinite(balance) || balance < 0) return false;
  const total = getGiftComboCost(unitCost, quantity);
  return total > 0 && balance >= total;
}
