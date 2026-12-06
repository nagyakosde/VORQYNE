/**
 * Client-side gift audio policy.
 * Production playback must be implemented against a native audio mixer.
 * This pure coordinator describes deterministic priority and ducking.
 */
export type GiftEffect = { id:string; priority:number; durationMs:number; soundKey:string };
export const LIVE_DUCK_DB = -12;
export const DUCK_ATTACK_MS = 180;
export const DUCK_RELEASE_MS = 650;
export function orderGiftEffects(effects:GiftEffect[]):GiftEffect[] {
  return [...effects].sort((a,b)=>b.priority-a.priority || a.id.localeCompare(b.id));
}
export function nextGiftEffect(effects:GiftEffect[]):GiftEffect|null {
  return orderGiftEffects(effects)[0] ?? null;
}
