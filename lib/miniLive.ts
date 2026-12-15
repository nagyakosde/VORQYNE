export type MiniLive = { sessionId: string; host: string } | null;
let current: MiniLive = null;
const listeners = new Set<(value: MiniLive) => void>();
export function setMiniLive(value: MiniLive) { current = value; listeners.forEach(fn => fn(value)); }
export function subscribeMiniLive(fn: (value: MiniLive) => void) { listeners.add(fn); fn(current); return () => { listeners.delete(fn); }; }
