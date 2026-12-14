export type GiftEffectEvent = {
  id: string;
  giftId: string;
  giftName: string;
  quantity: number;
  receivedAt: number;
};

export const GIFT_EFFECT_DURATION_MS: Record<string, number> = {
  aether: 2970,
  prisma: 2970,
  ignis: 3960,
  velocity: 3960,
  noctis: 3927,
  nexus: 5379,
};

export function getGiftEffectDuration(name: string): number {
  return GIFT_EFFECT_DURATION_MS[name.toLowerCase()] ?? 3000;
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
