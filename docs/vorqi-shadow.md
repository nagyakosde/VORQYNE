# VORQI shadow/háttér mód — beépítésre kész csomag (2026-12-28)

Ákos utasítása: VORQI hasznosítsa magát appon belül, ne csak csevegjen,
fejlesztésben is vegyen részt, de felhasználóknak láthatatlanul, kritikus
hiba nélkül, nem túl szigorúan, állítható szigorúsággal.

## Kemény szabályok kódban
- Alapból **KI** (`mode:'off'`), enyhe szigorúság.
- Shadow módban csak OWNER-nak szóló javaslat: nincs tiltás, elrejtés,
  értesítés, szankció. Automata végleges tiltás és automata kódélesítés/OTA
  configból sem kapcsolható be (`sanitizeConfig` zárak).
- **Appot érintő VORQI javaslat/változtatás csak Ákos jóváhagyása ÉS Veyra
  ellenőrzése ÉS zöld tesztek után élesedhet** (`canDeploy`, SQL check).
- Fejlesztési javaslat (összeomlás, feltöltési hiba, panasz jelből) csak
  OWNER-nak látszik, státusza `pending_owner_and_veyra`.
- Minden esemény láncolt naplóbejegyzést kap (`shadowAuditEntry`).
- OWNER kapcsoló: `app/vorqi-owner.tsx` (ki/shadow + szigorúság), nem-owner
  fióknak nem jelenik meg tartalom; profilmenübe csak owner esetén kerülhet.

## 32 nyelves szókincs
`lib/vorqiVocabulary32.json`: mind a 32 nyelv (hu en de fr es it pt nl pl cs
sk ro bg hr sr sl uk ru el sv da fi nb et lv lt ga mt sq mk bs is), a meglévő
48 alap UI-kulcsra építve, 12 új VORQI kulccsal nyelvenként. Állapot őszintén:
hu forrás, többi `draft_needs_review` — anyanyelvi ellenőrzés előtt nem kész.
Bővítési tartományok hátra: általános kommunikáció, kódolás/fejlesztés,
panaszkezelés/fellebbezés, LIVE/ajándék/keret/kerék/játék, webshop, korhatár.
Ezeket nyelvenként ellenőrzött szólistával kell feltölteni, nem kitalált
kész fordításként.

## Backend tervezet
`supabase/migrations/202612280002_vorqi_shadow_DRAFT.sql` — nem futtatva.
Config singleton alapból off/lenient, zárak check constrainttel, RLS kliens
policy nélkül (felhasználó semmit nem lát), javaslat tábla kettős jóváhagyással.

## Miért nincs OTA/backend aktiválás ebben a körben
A meglévő appkód helyi pillanatképe futtatási biztonsági ellenőrzésen
fennakadt, ezért azt nem futtattam/teszteltem és vakon nem OTA-ztam.
Beépítéshez Ákos kifejezett engedélye kell a repó kódjának futtatására
tesztekhez, utána: fájlok appba, OWNER menüpont, tesztek+TypeScript+bundle,
OTA preview/runtime 0.4.15, S23 ellenőrzés. Backend aktiválás külön jóváhagyással.

## Tesztek
`node --test tests/*.test.mjs` — zárak, shadow, szigorúság, kettős jóváhagyás,
32 nyelv. Korábbi moderációs prototípus: 16/16 zöld.
