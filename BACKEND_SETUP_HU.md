# VORQYNE – Supabase backend beállítása

A `supabase/migrations/202612070001_initial_social_backend.sql` az első adatbázis-migráció. A GitHubba mentés még nem futtatja le a Supabase-projekten.

## Mit hoz létre?
- Profilok és automatikus profil-/üres COIN-tárca létrehozása új Auth-felhasználónál.
- Posztok (videó/kép), követések, kedvelések, mentések és kommentek.
- Ajándékkatalógus a VORQYNE COIN-értékekkel.
- COIN-tárca és tranzakciós napló.
- Atomi `send_gift` adatbázis-függvény: ellenőrzi a küldő egyenlegét, terheli/jóváírja a két tárcát, és naplózza az ajándékot.
- RLS hozzáférés-szabályok. A mobilkliens nem írhat közvetlenül COIN-egyenleget vagy tranzakciós naplót.

## Bekapcsolás telefonról
1. Hozz létre egy Supabase projektet.
2. Dashboard → SQL Editor.
3. Nyisd meg a fenti migrációs fájlt a GitHubon, másold ki a teljes SQL-t, és futtasd le az SQL Editorban.
4. Supabase → Project Settings → API: másold ki a Project URL-t és a publishable/anon kulcsot.
5. A projekt helyi `.env` fájljában add meg az `.env.example` szerinti `EXPO_PUBLIC_SUPABASE_URL` és `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` értékeket.

## Biztonság
- A service-role kulcsot soha ne tedd a mobilalkalmazásba vagy nyilvános GitHubra.
- Vásárolt COIN csak Google Play / Apple vásárlási nyugta szerveroldali ellenőrzése után írható jóvá. Ez a migráció nem tartalmaz kliensoldali pénzfeltöltést.
- Videótároláshoz külön Storage bucket és bucket policy, LIVE-hoz külön WebRTC/SFU infrastruktúra szükséges.
- Ez az első adatbázis-alap, nem kész éles szolgáltatás és nem teljes GDPR/biztonsági audit.

## Következő fejlesztési lépések
1. Auth bekötése a regisztrációba és belépésbe.
2. Feed, profil, komment, követés és kedvelés adatlekérdezések.
3. Storage feltöltési szabályok és videófeltöltés.
4. Szerveroldali vásárlásellenőrzés és COIN-jóváírás.
5. LIVE, ajándékesemények valós idejű közvetítése, moderáció és tesztek.
