# VORQYNE – fejlesztési állapot

Frissítve: 2026-12-12

## Jóváhagyott vizuális referencia
- A teljes alkalmazás elsődleges referenciája: a felhasználó által feltöltött VORQYNE teljes app-illusztráció.
- A LIVE-ajándékok elsődleges referenciája: a felhasználó által feltöltött külön LIVE-ajándék illusztráció.
- A Bitcoin/BTC arculat nem része a VORQYNE tervének. A COIN saját arany V-jelzést kap.

## Ebben a fejlesztési körben
- Hat különálló ajándékkép került a repositoryba: assets/gifts/aether.jpg, prisma.jpg, ignis.jpg, velocity.jpg, noctis.jpg és nexus.jpg.
- A GiftArtwork komponens ezeket a képfájlokat használja; nem Ionicons alakzatokból rajzolja újra az ajándékokat.
- A VORQYNE belépőképernyő átalakítva az elfogadott terv középre rendezett logó + bejelentkezés + regisztráció elrendezésére.
- Hozzáadva a központi arany V COIN-jelzés, használatban a boltban, a LIVE-ajándékválasztóban és a pénztárcában.
- A COIN-feltöltő felület csomagjai és megjelenített tervezett árai az illusztrációhoz igazítva: 100 / 550 / 1 200 / 2 500 COIN; 1,19 / 5,49 / 10,99 / 21,99 EUR.
- A valódi fizetés továbbra sincs bekötve; a felület nem indít valós terhelést és nem ír jóvá COIN-t.
- A fő videófolyam felső navigációja a referencia „Követed / Neked / Trending / Keresés” elrendezéséhez igazítva.
- A profil videórácsa háromoszlopos, tényleges médiabélyegképeket használ.
- A regisztrációhoz bekerült a feltételek elfogadásának kötelező jelölése.
- A korábbi prémium színrendszer és az animált LIVE-ajándékküldés vizuális visszajelzése megmaradt.

## Korábban ellenőrzött
- A korábbi kódállapot npx tsc --noEmit ellenőrzése sikeres volt.
- A korábbi Node-tesztek eredménye 2 sikeres, 0 sikertelen.
- Az előző preview OTA-frissítés sikeresen publikálódott, de az a mostani, új referenciához igazított képfájlokat és képernyőmódosításokat még nem tartalmazza.

## 2026-12-12 – közös képernyődesign frissítés
- A közös `FeaturePage` komponens új prémium fejlécet kapott VORQYNE márkajelzéssel, lila/cián akcentussal, üvegszerű hero-panellel és egységes, kétoszlopos gyorsnavigációs csempékkel.
- A helykitöltő képernyőkön a funkció hiányát továbbra is egyértelműen jelezzük; a vizuális belépőoldal nem állítja, hogy a mögöttes backend már elkészült.
- Commit: `f23833d86d4e407785159d0cb2766c94d3b6dd27`.

## Még hátralévő munka – ne adjuk ki véglegesnek
- Az összes további képernyő teljes vizuális összehangolása a referencia alapján.
- Üzenetek és beszélgetések valódi backendje: a jelenlegi Supabase-migrációkban nincs conversations/messages séma, ezért az üzenetlista még nem kész funkció.
- Értesítések, beállítások és további FeaturePage helyőrzők tényleges képernyőkre cserélése.
- A LIVE-ajándék esemény valós idejű továbbítása minden nézőnek.
- Natív ajándékhangok és valódi hangkeverő/ducking.
- Fizetési szolgáltató és szerveroldali COIN-jóváírás.
- Teljes TypeScript-ellenőrzés, tesztek és Android-eszközös vizuális ellenőrzés a mostani módosítások után.


## 2026-12-12 – teljes alkalmazás prémium vizuális egységesítési kör
- A közös `PremiumUI.tsx` komponenskészlet egységesített lila/ibolya/cián megjelenést, finom fényperemeket, következetes kártyákat, gombokat, címeket, státuszjelzéseket és szekciófejléceket kapott.
- A régebbi `UI.tsx` primitívek stílusa is azonos vizuális rendszerhez igazítva, hogy a régi képernyők se térjenek el.
- A közös `FeaturePage` minden, erre épülő útvonalon személyre szabott modulcímet, leírást és következő fejlesztési lépést jelenít meg; a még nem bekötött funkciókat figyelmeztetéssel jelöli.
- A helykitöltő modulok egységes navigációt és prémium alsó navigációt kapnak; a felületek nem mutatnak hamis üzeneteket, eseményeket vagy statisztikákat.
- Az üzenetközpont és az üzenetkérelmek külön, prémium képernyőt kaptak; az inbox útvonal az üzenetközpontra vezet.
- A közös dizájnréteg módosítása önmagában nem jelenti az összes funkció backendjének elkészültét. A LIVE vendégkezelés, moderáció, zenei katalógus, részletes adatvédelem és egyes analytics nézetek továbbra is fejlesztendők.
- A módosítások ellenőrzése GitHub Actions alatt fut; az automatikus frissítési konfigurációhoz nem nyúltunk.

- A fő videófolyam, az értesítések és a beállítások is a közös, prémium alsó navigációt használják; a feed videós tartalmánál a leírás a navigáció fölé került, hogy ne takarja egymást a két réteg.
- A helykitöltő modulok kontextusleírása kibővült a követési kérelmek, követőlisták, kifizetések, tranzakciók, Premium és kommentválaszok útvonalaival.


## 2026-12-12 – prémium megjelenés véglegesítő kör
- A Hangtár önálló, prémium VORQYNE Sound felületet kapott hullámforma-vizuállal, funkció-gyorselérésekkel és egyértelmű katalógusállapot-jelzéssel.
- A LIVE hangbeállítások önálló, egységes audio-réteg áttekintést kaptak. A tényleges natív keverés még nincs kész, ezért a felület ezt jól láthatóan jelzi.
- Az Értesítési központ a már adatvezérelt, prémium Értesítések képernyőt használja, nem külön helykitöltő oldalt.
- A COIN-pénztárca, Alkotói központ és Piszkozatok képernyők megkapták az egységes lebegő alsó főnavigációt és a hozzá tartozó biztonságos alsó térközt.
- A Beállítások képernyő hiányzó PrimaryNav importja javítva.
- Az automatikus frissítési konfigurációhoz nem történt módosítás.
- A kódos dizájnfrissítés Android ellenőrzése és OTA publikálása a fenti beállításimport-javító commiton sikeres volt. Az új képernyő-stílusok külön buildellenőrzése még szükséges.
- A teljes vizuális specifikáció backendhez kötött funkcióit (valós hangkönyvtár, natív audio mixer, privát üzenetküldés, valós fizetés stb.) ez a dizájnkör nem állítja késznek.


- A külön videólejátszó teljes képernyős, VORQYNE-brandelt megjelenést, lebegő vissza/megosztás vezérlőket és alsó kontrasztos leírásréteget kapott. Az immersive lejátszás szándékosan nem mutat alsó főnavigációt.

## 2026-12-12 – feed és alkotói előnézet
- A kezdőlap felső feedváltója a jóváhagyott elrendezéshez igazítva: **Követed · Neked · Trending**, külön keresés ikonnal.
- A Követed fül továbbra is a bejelentkezett felhasználó által követett alkotók nyilvános videóit kéri le.
- A Trending fül a legfrissebb 30 nyilvános bejegyzést a hozzájuk tartozó kedvelések száma alapján rendezi; ez jelenleg egyszerű népszerűségi rangsor, nem személyre szabott ajánlórendszer.
- Üres „Neked” és Trending feed esetén külön CreatorVideoPreview komponens jelenik meg: változó színvilágú, saját vektoros alkotóillusztrációval és lejátszásjelzéssel. A kártya a Felfedezés képernyőre navigál.
- A Követed üres állapota külön szöveget és alkotófelfedezési elérést kapott.
- A meglévő kedvelés, mentés, követés, komment, megosztás, ajándékküldés és PrimaryNav navigáció érintetlen maradt.
- A frissítés a feature/android-eas-updates ágra került. TypeScript, unit teszt és Android export eredménye a GitHub Actions ellenőrzése után rögzítendő.
