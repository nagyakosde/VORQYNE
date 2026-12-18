// Valódi név ellenőrzése regisztrációhoz.
// A valódi név privát adat: nem jelenik meg másoknak az appban,
// csak az életkor-ellenőrzéshez és fiókbiztonsághoz tartozik.
export function normalizeRealName(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function validateRealName(value: string): string | null {
  const name = normalizeRealName(value);
  if (name.length < 5 || name.length > 80) return null;
  const parts = name.split(' ');
  // Legalább vezetéknév + keresztnév kell, hogy ne becenév/gibberish legyen.
  if (parts.length < 2 || parts.length > 5) return null;
  for (const part of parts) {
    // Betűk (ékezetekkel is), kötőjel, aposztróf és pont megengedett.
    if (!/^[\p{L}][\p{L}'’.-]*$/u.test(part)) return null;
    const letters = part.replace(/[^\p{L}]/gu, '');
    if (letters.length < 2) return null;
    // Ugyanaz a betű ismételve (pl. "aaaa bbbb") nem valódi név.
    if (/^(.)\1+$/u.test(letters.toLocaleLowerCase('hu-HU'))) return null;
  }
  return name;
}
