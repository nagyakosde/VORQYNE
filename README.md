# VORQYNE – prémium mobilalkalmazás UI-forrás

A projekt a korábban elkészült VORQYNE látványtervek és a `docs/VORQYNE_MASTER_SPEC_HU.md` alapján készült. Android-first React Native / Expo Router / TypeScript felépítés, közös iOS-kompatibilis kódbázisra előkészítve.

## Eredeti vizuális referencia

- `assets/reference/vorqyne-original-showcase.png` – részletes 20 képernyős VORQYNE kollázs.
- `assets/reference/vorqyne-full-design-system.png` – széles, teljes funkció- és dizájnrendszer referencia.
- `assets/vorqyne-mark.svg` – a korábbi látványterv szögletes, neonlila-cián V emblémája.

## Indítás

```bash
npm install
npx expo start
```

A natív LIVE/audio/video integrációkhoz később Expo development build szükséges.

## Projektstruktúra

- `app/` – Expo Router képernyők és útvonalak.
- `src/components/` – közös UI- és márkakomponensek.
- `src/design-system/` – design tokenek és komponensszabályok.
- `src/modules/` – üzleti modulok helye.
- `src/data/screenCatalog.ts` – az 53 tervezett képernyő jegyzéke.
- `docs/` – teljes termékspecifikáció, referencia és állapot.

## Fontos státusz

Ez a ZIP a korábbi látványtervhez igazított, bővített mobil UI-forráscsomag. Nem állítja, hogy a teljes platform backendje, LIVE infrastruktúrája, fizetési rendszere, szerveroldali COIN-ledgere, moderációs adminja vagy az összes 53 képernyő végleges üzleti logikája már éles és tesztelt. A hiányzó integrációkat a `docs/IMPLEMENTATION_STATUS.md` sorolja fel. Ne használd éles pénzügyi vagy közösségi szolgáltatásként backend és biztonsági tesztek nélkül.
