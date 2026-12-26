export type GiftEffectEvent = {
  id: string;
  giftId: string;
  giftName: string;
  quantity: number;
  receivedAt: number;
  assetUrl?: string | null;
  rarity?: string;
};

export const GIFT_EFFECT_DURATION_MS: Record<string, number> = {
  'neon-rozsa': 2200,
  'csillagpor-kave': 2200,
  'holdfeny-lufi': 2200,
  szivfeny: 2200,
  tapsvihar: 2200,
  'konfetti-agyu': 2200,
  'neon-mikrofon': 2200,
  fenykorona: 2200,
  aether: 2999,
  prisma: 2999,
  ignis: 3999,
  velocity: 3999,
  noctis: 3999,
  nexus: 5499,
};

export function getGiftEffectDuration(name: string): number {
  const key = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, '-');
  return GIFT_EFFECT_DURATION_MS[key] ?? GIFT_EFFECT_DURATION_MS[name.toLowerCase()] ?? 3000;
}

/** A stale timeout is allowed to finish only the exact event it was created for. */
export function canFinishGiftEffect(activeEventId: string | null, finishingEventId: string): boolean {
  return activeEventId !== null && activeEventId === finishingEventId;
}

export function appendGiftEffectQueue(
  queue: GiftEffectEvent[],
  event: GiftEffectEvent,
  maxQueued = 12,
): GiftEffectEvent[] {
  if (queue.some(item => item.id === event.id)) return queue;
  return [...queue, event].slice(-maxQueued);
}
