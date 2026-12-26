// Videólapozás gesztusküszöbei (Főoldal feed + profilvideó-lejátszó).
// Ákos S23-visszajelzése (2026-12-26): a lapozás nem volt elég érzékeny,
// rövid, könnyű húzásra is reagálnia kell, koppintásra viszont nem.

/** Függőleges húzás elfogása: már 6px után, ha függőlegesen domináns. */
export function shouldCaptureVideoSwipe(dx, dy) {
  return Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx);
}

/**
 * Lapozási irány felengedéskor: 1 = következő (felfelé húzás),
 * -1 = előző (lefelé húzás), 0 = nincs lapozás.
 * 18px lassú húzás is lapoz; 10px-től gyors húzás (vy) is elég.
 * Koppintás és lassú rövid húzás nem lapoz.
 */
export function videoSwipeDirection(dy, vy) {
  const distance = Math.abs(dy);
  const fastEnough = distance >= 10 && Math.abs(vy) >= 0.3 && Math.sign(vy) === Math.sign(dy);
  if (distance < 18 && !fastEnough) return 0;
  return dy < 0 ? 1 : -1;
}
