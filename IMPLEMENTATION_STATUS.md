# Implementációs státusz – őszinte áttekintés

## Elkészült alapok
- Prémium sötét/lila/cián VORQYNE arculat, embléma és wordmark.
- Belépési, regisztrációs, videófolyam, felfedezés, létrehozás, LIVE, profil és ajándékbolt képernyővázak.
- 2026-12-07: Supabase projekt csatlakoztatva: `VORQYNE` (EU, `hkbebfghjctlymalgcvc`).
- A Supabase adatbázisba telepítve: profiles, posts, follows, post_likes, post_bookmarks, comments, gifts, coin_wallets, coin_transactions, gift_events, notifications.
- Mind a 11 public tábla RLS-védelemmel aktív.
- Két adatbázis-migráció sikeresen lefutott: `initial_social_backend`, `harden_function_privileges`.
- Atomi COIN-ajándékküldő függvény; a kliens nem írhat közvetlenül COIN-egyenleget vagy tranzakciós naplót.
- 2026-12-07: Supabase Auth kliens bekötve a mobilkliensbe, tartós session tárolással.
- E-mail/jelszó regisztráció és bejelentkezés bekötve; a regisztráció a profil-trigger számára átadja a felhasználónevet.
- A publikus Supabase URL és publishable kulcs a kliensben használható; titkos service-role/secret kulcs nincs a mobilkliensben.

## Még nem tekinthető késznek / élesnek
- A mobilalkalmazás regisztrációs és bejelentkezési folyamatát még nem próbáltuk ki valós készüléken.
- E-mail megerősítés és jelszó-visszaállítás felhasználói folyamatának teljes ellenőrzése.
- Google és Apple OAuth szolgáltatók konfigurálása.
- A `post-media` Storage bucket és tulajdonoshoz kötött RLS-szabályok telepítve és SQL-lekérdezéssel ellenőrizve a Supabase-projektben: nyilvános olvasás, saját mappába feltöltés/módosítás/törlés; 500 MiB fájlméretkorlát és engedélyezett média MIME-típusok.
- Valós videófeltöltés, transzkódolás, feed API és ajánlórendszer.
- LiveKit/WebRTC élő videó, chat, vendégek, reconnect és terhelési tesztek.
- Szerveroldali gift event fan-out, esemény-visszajátszás és minden néző közti szinkron.
- Natív gift audio mixer/ducking és a saját, jogtiszta hanganyagok.
- Google Play Billing / Apple IAP, nyugtaellenőrzés, COIN-vásárlás, alkotói bevétel és kifizetések.
- Teljes moderációs/admin backend, push értesítések és analitika.
- Minden 53 képernyő részletes, végleges interakciós, loading, empty és error állapota.

## 2026-12-11 – videóstúdió első működő alapja
- A korábbi `video-editor.tsx` helykitöltő helyett elkészült a videógaléria/kameraválasztás, videóelőnézet, lejátszás/szünet, lejátszási sebesség (0,75×–1,5×), eredeti hang némítása és továbbhaladás a közzétételi képernyőre.
- A meglévő Expo Image Picker és Expo Video csomagokra épül; új natív függőség nem került a projektbe.
- **Még nincs kész:** tényleges képkocka-vágás és export, filterek, effektek, felirat/zenesáv beégetése. Ezeket csak a natív videófeldolgozás és export sikeres megvalósítása után lehet késznek jelölni.
- A módosítás commitja: `1b251773f68c590112cf2403bc5d1e0643ad8406`. GitHub Actions Android bundle + TypeScript ellenőrzés elindult; az eredmény még ellenőrzés alatt.
- 2026-12-11: a `post-media` bucket migrációja a Supabase `hkbebfghjctlymalgcvc` projektben is lefutott. Ellenőrző SQL-lekérdezés visszaigazolta a bucketet, a 500 MiB limitet, a MIME-listát és mind a négy Storage policy jelenlétét.

## Biztonsági ellenőrzés
- A Supabase security advisor a kezdeti telepítés után jelzett túl széles SECURITY DEFINER jogosultságokat; ezeket szűkítettük.
- A fennmaradó figyelmeztetés az autentikált felhasználók számára engedélyezett `send_gift` RPC-re vonatkozik. Ez szándékos: a függvény a bejelentkezett küldő azonosítóját az `auth.uid()` értékből veszi, ellenőrzi a címzettet és az egyenleget, majd atomi tranzakcióban könyveli az ajándékot.
- A kliensbe kizárólag publikus publishable kulcs kerülhet. A service-role/secret kulcs soha.

## Tesztstátusz
A Supabase migrációk sikerét, a 11 tábla létezését és az RLS bekapcsolását a Supabase eszközökkel ellenőriztük. A TypeScript típusellenőrzés, automatizált tesztek, Expo Android/iOS build és valós készülékes Auth-próba ebben a munkamenetben még nem futott le. Éles használat előtt ezek szükségesek.


## 2026-12-07 – vizuális specifikáció frissítése
- A részletes, 20 funkciócsoportot lefedő magyar UX/vizuális specifikáció bekerült: `VORQYNE_VISUAL_SPEC_HU.md`.
- A demó feed alkotófelirata `@NagyAkos`, a hangforrás neve `Nagy Ákos`.
- A `creator-portrait-reference.png` személyes portré bináris fájlja a GitHub `main` ágon visszaállítva/frissítve; ellenőrzött méret: 2 441 060 bájt. A főképernyő és a profil ezt a fájlnevet használja.


## 2026-12-07 – feed navigáció és portré
- A `creator-portrait-reference.png` aktuális GitHub blobja 2 441 060 bájt; a korábbi 2 bájtos hibás tartalom helyett a teljes PNG került vissza a `main` ágra.
- A főoldali videófolyam alsó navigációja mostantól állandóan látható: Kezdőlap, Felfedezés, Létrehozás, LIVE, Profil. A Létrehozás elem kiemelt.
- A feed alkotói feliratának helyét az alsó navigáció fölé emeltük.
- A módosítások GitHubra mentve; Expo böngészős és készülékes ellenőrzés, TypeScript-ellenőrzés még szükséges.


## 2026-12-12 – kezdőlap és feed vizuális finomítás
- Üres feed esetén a kezdőlap egy meglévő VORQYNE creator-preview illusztrációval és felfedezésre vezető CTA-val jelenik meg; ez egyértelműen előnézet, nem hamis, publikált bejegyzés.
- A feed az alkotó `avatar_url` mezőjét is lekéri; hiányzó profilkép esetén a tárolóban lévő creator-preview képet használja vizuális helyettesítőként.
- A szerző mellett megjelenik az eredeti hang jelölése, a videóknál pedig külön némítási és lejátszás/szüneteltetési vezérlő érhető el.
- A meglévő függőleges lapozás, kedvelés, követés, komment, megosztás, ajándékküldés és alsó navigáció változatlanul megmaradt.
- A GitHub Actions ellenőrzés mostantól az `npm test` tesztfuttatást is elvégzi a TypeScript-ellenőrzés és Android Expo-export mellett.
- A módosítások készülékes megjelenését és az éles videólejátszást továbbra is Androidon kell ellenőrizni.
