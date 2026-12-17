# VORQYNE Webshop – előkészítés és élesítési sorrend

Állapot: **előkészítve, nem éles**. Valódi fizetés és rendelés csak Gewerbe-bejelentés és ELSTER adóügyi regisztráció után indulhat.

## Ami már a kódban van

- Printful-termékek kategóriái: Ruházat, Cipő, Ajándéktárgyak, Matrica.
- Ismert változatok:
  - Póló: S–3XL
  - Kapucnis: S–5XL
  - Sapka: egy méret
  - Bögre: 11 / 15 / 20 oz
  - Matrica háttérszín nélkül, csak szárnyas V logóval, átlátszó háttérrel: 4" × 4", 5,5" × 5,5"
  - iPhone/Samsung tok: a pontos modelllista még Printful-szinkronra vár.
  - Cipő: alacsony szárú, magas szárú, belebújós és sportcipő típus előkészítve, mindegyiken ugyanazzal a szárnyas V logóval, de elérhetőség, szín, méret és ár ellenőrzéséig nem vásárolható.
- Ruházati és ajándéktárgyaknál színválasztó szerkezet van; jelenleg csak megerősített alapszín látszik vásárolható opcióként, további színek Printful-ellenőrzés után kerülnek be.
- Kosár AsyncStorage-mentéssel, azonos tételek összevonásával, darabszám-szerkesztéssel és törléssel.
- A kosár csak kezdő árakkal számolt részösszeget mutat. Nincs kitalált szállítási díj.
- A „Rendelés leadása” gomb jelenleg VORQYNE párbeszédablakban jelzi, hogy a rendelés még nem éles.
- Supabase migráció előkészítve: `supabase/migrations/202612170001_shop_orders.sql`.
- Edge Function előkészítve:
  - `supabase/functions/shop-create-checkout/index.ts`
  - `supabase/functions/shop-stripe-webhook/index.ts`
  - közös szerverkatalógus: `supabase/functions/_shared/shopCatalog.ts`
- A backend alapból kikapcsolt: `COMMERCE_ENABLED` csak pontosan `true` értékkel enged checkoutot és Printful-rendelést.
- Pontos változatár vagy Printful sync variant ID hiányában a checkout szerveroldalon is megtagadja az indulást.

## Titkok – soha ne kerüljenek appba, repóba vagy chatbe

Csak Supabase Edge Function secretként állíthatók be:

- `COMMERCE_ENABLED=false` induláskor
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `PRINTFUL_API_TOKEN`
- `PRINTFUL_STORE_ID`
- `SHOP_SUCCESS_URL`
- `SHOP_CANCEL_URL`

A Supabase által biztosított `SUPABASE_URL`, `SUPABASE_ANON_KEY` és `SUPABASE_SERVICE_ROLE_KEY` szintén csak szerveroldalon használható. A service role kulcs soha nem kerülhet mobilappba.

## Élesítés előtti kötelező lépések

1. Gewerbe bejelentése a Gemeinde felé.
2. ELSTER adóügyi regisztráció, áfa/Kleinunternehmer és EU-értékesítés tisztázása.
3. Jogi oldalak: Impressum, adatvédelem, ÁSZF, elállás/visszaküldés, szállítási tájékoztató, GPSR termékbiztonsági adatok.
4. Legalább 3000 px széles, átlátszó, nyomdai minőségű szárnyas V logó feltöltése Printfulba és minden termék előnézetének ellenőrzése.
5. Printful-katalógus szinkronizálása:
   - pontos iPhone- és Samsung-modelllista;
   - ruházati, ajándéktárgy- és cipő alapszínek;
   - cipőtípusok, cipőméretek és árak;
   - minden változat pontos ára;
   - minden változat `printfulSyncVariantId` értéke;
   - készlethiányos termék azonosítása;
   - szállítási díjak országonként;
   - termék mockup képek.
6. Mintarendelések és minőségellenőrzés: anyag, nyomat, matrica tartóssága, bögre, telefontok, csomagolás és szállítási idő.
7. Supabase migráció futtatása.
8. Edge Functionök telepítése kikapcsolt állapotban.
9. Stripe test mode:
   - test secret és webhook secret beállítása;
   - webhook végpont regisztrálása;
   - sikertelen, sikeres és ismételt webhook tesztelése;
   - Printful test/draft rendelés ellenőrzése éles gyártás nélkül.
10. Appoldali checkout bekötése a `shop-create-checkout` függvényhez és a Stripe Checkout megnyitása.
11. Csak ezután állítható `COMMERCE_ENABLED=true`, éles Stripe/Printful titkokkal.

## Fontos korlátok

- A jelenlegi appképek illusztrációk, nem Printful mockupok és nem nyomdai fájlok.
- A telefonmodellek, cipőelérhetőség, további alapszínek és pontos változatárak szándékosan nincsenek kitalálva.
- A backend kód előkészítés, nem telepített szolgáltatás.
- A webhook fizetést rögzít, de kikapcsolt commerce mellett nem hoz létre Printful-rendelést.
