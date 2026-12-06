# VORQYNE – Master termék-, UX/UI- és műszaki specifikáció

**Dokumentumverzió:** 1.0 – követelmény-összefoglaló  
**Dátum:** 2026. december 6.  
**Projekt:** VORQYNE – prémium, globális közösségi videó- és LIVE-platform  
**Célplatform:** Android és iOS, közös mobilalkalmazás-kódbázissal  
**Fejlesztési környezet:** GitHub, telefonról is kezelhető felhőalapú fejlesztés  
**Állapot:** átfogó követelményterv; az egyedi képernyőtervek és a nyitott termékdöntések jóváhagyása még hátravan

> **Fontos dokumentumhatár:** ez a fájl a VORQYNE mester-specifikációja, nem futtatható alkalmazáskód, nem APK/IPA, és nem a végleges forráskódcsomag. Nem módosítja az alkalmazás buildjét. A felhasználó kifejezett elvárása szerint az alkalmazás forrásfájljait csak az elfogadott teljes funkció- és dizájnkör elkészülte, integrációja és tesztelése után adjuk át.

---

## 1. Termékvízió

A VORQYNE egy saját arculattal rendelkező, prémium közösségi videóplatform. Rövid videókat, képeket, személyes profilokat, felfedezést, privát üzenetküldést, valós idejű LIVE-közvetítéseket, animált ajándékokat és virtuális COIN-gazdaságot kapcsol össze.

A cél nem egy meglévő közösségi alkalmazás egyszerű másolata. A VORQYNE önálló, felismerhető vizuális és hangélményt kap, és később globális közösségi szolgáltatássá bővíthető.

### 1.1 Alapelvek – nem feladható követelmények

1. **Content first:** videó és LIVE közben sem állandó menüsáv, sem más kezelőelem nem takarhatja feleslegesen a tartalmat.
2. **Immersive megjelenítés:** a navigáció videó és LIVE közben alaphelyzetben rejtett; alulról előhívható, majd visszazárható.
3. **Prémium vizuális minőség:** nem készülhet fapados, ideiglenes vagy a jóváhagyott látványtervektől eltérő alapfelület.
4. **Moduláris fejlesztés:** minden üzleti funkció külön modulban, világos interfészeken keresztül működik.
5. **Meglévő működés védelme:** új funkció nem módosíthatja észrevétlenül egy már működő modul belső logikáját. Szükséges kapcsolódás csak dokumentált interfészen és regressziós teszttel változhat.
6. **Valódi működés:** a gomboknak és képernyőknek tényleges funkciót kell végezniük. Nem fogadható el kattintható, de üres demófelület.
7. **Biztonságos pénzügyi logika:** COIN-egyenleg, vásárlás, ajándékozás és alkotói bevétel kizárólag szerveroldali ellenőrzéssel kezelhető.
8. **Valós idejű élmény:** a LIVE kép/hang, a chat és az ajándékesemények külön, erre alkalmas technikai csatornát használnak.
9. **Tesztelt kiadás:** kódátadás és végleges csomag csak integrációs, típus-, build- és eszköztesztek után történhet.
10. **Telefonról végezhető munkafolyamat:** a GitHub és a felhőalapú fejlesztőkörnyezet legyen kezelhető mobilböngészőből is.

### 1.2 Amit nem ígérhetünk meg előre

- Az interneten a teljesen nulla késleltetés és minden hálózaton garantált akadásmentesség nem biztosítható. A cél a lehető legalacsonyabb késleltetés, jó kép-hang szinkron, adaptív minőség és hibából való gyors helyreállás.
- Egy nagy forgalmú, globális LIVE-platform hosszú távú működtetése nem garantálható folyamatosan 0 eurós infrastruktúrával. A kezdeti fejlesztésnél ingyenes vagy ingyenes keretű szolgáltatásokat kell előnyben részesíteni; a skálázási költségeket előre mérni kell.
- A specifikáció csökkenti a fejlesztési hibák kockázatát, de hibamentességet csak automatizált tesztelés, valós eszközön történő tesztelés és folyamatos monitorozás közelíthet meg.

---

## 2. Márka és vizuális identitás

### 2.1 Márkanév

**VORQYNE** – a projekt jelenlegi munkaneve. A végleges nyilvános márkaindítás előtt külön ellenőrizni kell a védjegyeket, hasonló írásmódú neveket, domainneveket, közösségi profilokat és alkalmazásbolti neveket. A név jelen dokumentumban projektazonosítóként szerepel, nem jogi elérhetőségi garanciaként.

### 2.2 Márkaüzenet

**Create. Connect. Inspire.**  
Magyar megfelelőként: **Alkoss. Kapcsolódj. Inspirálj.**

### 2.3 Alapvető vizuális irány

- Sötét, prémium, filmszerű felület.
- Fekete-kékes alap, mély grafit kártyák.
- Neonlila elsődleges fény, elektromos cián másodlagos fény.
- Finom, kontrollált fényudvarok; nem lehet minden elem egyszerre világító.
- Üveghatású, áttetsző, elmosott panelek a navigációnál és lebegő vezérlőknél.
- Modern, jól olvasható sans-serif betűcsalád; platformonként konzisztens tipográfiai skála.
- Prémium, egységes ikoncsalád; vegyes, véletlenszerű ikonstílus nem megengedett.
- Nagy, kényelmes érintési célok; egykezes használatra tervezett alsó vezérlők.
- Minden képernyő ugyanazt a Design Systemet használja.

### 2.4 Kiinduló színpaletta

| Szerep | Szín | Használat |
|---|---|---|
| Alap háttér | `#090D18` | fő app-háttér |
| Másodlagos háttér | `#111827` | panelek, rétegek |
| Kártyafelület | `#171D2C` | kártyák, lapok |
| Elsődleges lila | `#A78BFA` | aktív állapot, fő márkaszín |
| Erős lila | `#8155ED` | kiemelt CTA, Create gomb |
| Elektromos cián | `#42D9F5` | másodlagos kiemelés |
| Elsődleges szöveg | `#F8FAFC` | fő címek és szöveg |
| Másodlagos szöveg | `#929CB2` | leírás, metaadat |
| LIVE jelzés | `#FF3B65` | élő státusz |
| COIN arany | `#F6C453` | pénztárca, érték |
| Siker | `#34D399` | sikeres állapot |
| Figyelmeztetés | `#FBBF24` | figyelmeztetés |
| Hiba | `#FB7185` | hibaállapot |

A színek központi tokenek. Egy szín megváltoztatása nem igényelhet képernyőnkénti kézi javítást.

### 2.5 Animációs alapelvek

- Rövid, folyékony átmenetek; a mozgás nem lassíthatja a navigációt.
- A fontos műveleteknél egyértelmű vizuális visszajelzés.
- A prémium ajándékok külön, egyedi animációs csomagot kapnak.
- Az animációk a készülék teljesítményéhez igazodjanak; gyengébb eszközön könnyített változat jelenjen meg.
- „Csökkentett mozgás” beállítás esetén az effektek diszkrét változatra váltsanak.
- A képernyőváltások és a menüanimációk nem takarhatják ki a tartalom kritikus részeit.

---

## 3. Navigáció és teljes képernyős működés

### 3.1 Öt fő navigációs pont

1. **Kezdőlap (Home)** – videófolyam.
2. **Felfedezés (Explore)** – keresés, trendek, alkotók, kategóriák.
3. **Létrehozás (Create)** – középen kiemelt, prémium gomb.
4. **LIVE** – élő közvetítések felfedezése és indítása.
5. **Profil (Profile)** – saját fiók és alkotói eszközök.

### 3.2 Navigáció normál képernyőkön

A nem teljes képernyős oldalak alsó navigációs sávja üveghatású, lebegő, lekerekített panel lehet. Az aktív ikon lila fénykiemelést kap. A középső Create gomb nagyobb és vizuálisan hangsúlyosabb, de nem fedheti a tartalmat vagy a rendszer navigációs területét.

### 3.3 Navigáció videó és LIVE közben

- A folyamatos alsó menüsáv alaphelyzetben rejtett.
- A videó/LIVE teljes képernyős, a tartalmat nem takarhatja állandó navigáció.
- A navigáció a képernyő alsó biztonságos széléről indított felfelé húzással, illetve diszkrét menüjelző megérintésével hívható elő.
- A panel lefelé húzással vagy menüpont választása után bezárható.
- Inaktivitás után automatikusan visszahúzódhat.
- A gesztuszóna nem ütközhet a videók függőleges lapozásával, a LIVE chatmezővel vagy a rendszer Home-gesztusával.
- A gesztuskezelés kezdőpontja és prioritása külön tesztelendő Androidon és iOS-en.
- LIVE közben a chat, a gift panel és a navigáció különálló rétegek; nem nyílhatnak meg véletlenül egymás helyett.

### 3.4 Felső gyorsműveletek

Kezdőlapon/felfedezésben: keresés, értesítések, üzenetek. Teljes képernyős videónál ezek csak visszafogott, szükség esetén elrejthető elemek lehetnek.

---

## 4. Képernyő- és funkciókatalógus

Minden alábbi képernyő külön, jóváhagyandó, részletes mobil-látványtervet igényel. A nagy összefoglaló kollázs csak áttekintő referencia; nem helyettesíti a képernyőnkénti tervet.

### 4.1 Indítóképernyő és üdvözlés

**Megjelenés:** középen VORQYNE embléma és wordmark, sötét háttér, finom lila-cián fényhullám, visszafogott animáció.  
**Funkciók:** alkalmazás indulása, konfiguráció ellenőrzése, bejelentkezett felhasználó továbbítása, hálózati állapot kezelése, karbantartási/hibaképernyő.  
**Elfogadási feltétel:** ne ragadjon végtelen betöltésben; hiba esetén érthető újrapróbálkozási út legyen.

### 4.2 Regisztráció

**Mezők:** felhasználónév, e-mail, jelszó, jelszó megerősítése, szükséges hozzájárulások.  
**Funkciók:** felhasználónév-elérhetőség ellenőrzése, e-mail megerősítése, erős jelszó, hibajelzések, feltételek és adatvédelem megnyitása.  
**Opcionális szolgáltatók:** Google/Apple belépés; csak a megfelelő szolgáltatói konfiguráció és adatvédelmi feltételek után aktiválható.  
**Elfogadási feltétel:** duplikált név/e-mail kezelése, hálózati hiba, félbehagyott regisztráció, jelszóvisszaállítás.

### 4.3 Bejelentkezés és fiók-helyreállítás

E-mail/felhasználónév + jelszó, jelszó megjelenítése, elfelejtett jelszó, kijelentkezés, munkamenet biztonságos megőrzése, több eszköz kezelése, gyanús bejelentkezés jelzése.

### 4.4 Érdeklődési körök és személyre szabás

Választható kategóriák: például autók, sport, utazás, technológia, gaming, zene, életmód, család. A felhasználó több témát is jelölhet; később módosíthatja. A kiválasztás csak az ajánlórendszer egyik jele, nem zárja ki más tartalmak megjelenését.

### 4.5 Kezdőlap – teljes képernyős videófolyam

**Megjelenés:** teljes kijelzős, függőleges videó; sötétített alsó szövegátmenet; diszkrét márkajelzés; jobboldali interakciós oszlop; bal alsó alkotó/leírás/hang; alul vékony lejátszási folyamatjelző.  
**Feed-váltó:** Neked / Követések.  
**Műveletek:** kedvelés, komment, megosztás, mentés, követés, ajándék küldése, hang/eredeti hang megnyitása, profil megnyitása, jelentés/elrejtés.  
**Lejátszás:** automatikus lejátszás, csak az aktív videó hangja szóljon, előtöltés, videóváltás, hálózat- és minőségkezelés.  
**Elfogadási feltétel:** gyors függőleges váltás, nem torlódó lejátszások, háttérbe tett appnál megfelelő leállás/folytatás, navigáció nem takarhatja a videót.

### 4.6 Felfedezés és keresés

Keresés felhasználókra, videókra, hashtagekre és hangokra; trendek; kategóriák; népszerű alkotók; élő LIVE-ok; keresési előzmények; tiltott/érzékeny kifejezések moderációja. A keresési találatok külön típus szerint szűrhetők.

### 4.7 Tartalom létrehozása – választóképernyő

Választás: új videó rögzítése, galériából videó, fotó/képgaléria, LIVE indítása, piszkozatok. Kamera- és mikrofonengedélyeket csak a szükséges ponton kérünk.

### 4.8 Kamera és felvétel

Kamera elő-/hátlapi váltás, vaku, időzítő, felvétel indítása/szüneteltetése, több klip rögzítése, felvételi idő, felbontás és képkockasebesség eszközfüggő támogatással. Engedélymegtagadás esetén galériás feltöltési út maradjon elérhető.

### 4.9 Videó- és képszerkesztő

**Alapeszközök:** vágás, klip összeillesztés, sorrendmódosítás, sebesség, hangerő, zene, saját hang, szöveg, felirat, borítókép, képarány, színkorrekció, filter, effekt, matrica, átmenet.  
**Szerkesztési modell:** nem destruktív szerkesztési állapot; az eredeti média ne vesszen el mentés előtt.  
**Piszkozat:** lokálisan mentett vagy később felhőbe szinkronizált piszkozat, folytatás másik alkalommal.  
**Korlát:** jogvédett zenét/effektet csak megfelelő licenc vagy felhasználási engedély esetén használunk.

### 4.10 Közzététel és feltöltés

Leírás, hashtag, megjelölések, láthatóság (nyilvános/követők/privát – végleges adatvédelmi modell szerint), komment engedélyezése, letöltés/újrafelhasználás szabályai, borítókép, feltöltési folyamatjelző, megszakadt feltöltés folytatása, szerveroldali médiaellenőrzés és transzkódolás.

### 4.11 Profil

Profilkép, borítókép, név, egyedi felhasználónév, bemutatkozás, linkek, hitelesítési jelzés, követők/követések, összesített aktivitás, videók, képek, kedvencek, mentett tartalmak, LIVE-előzmények, profilmegosztás, tiltás/jelentés, profiladatok szerkesztése. A követő- és kedvelésszámok szerveroldali adatból érkeznek.

### 4.12 Követési rendszer és közösségi interakciók

Követés/követés visszavonása, követési kérelmek privát profilnál, követőlista, követettek listája, kedvelések, kommentek, válaszok, kommentrögzítés, kommentjelentés, tartalommentés, megosztási hivatkozás. Minden művelet legyen idempotens és visszajelzéssel ellátott.

### 4.13 Kommentek és hozzászólási panel

A videó mellett megnyíló alsó/félképernyős üvegpanelek; billentyűzetbarát elrendezés; válaszok és rendezés; tiltás, elrejtés, jelentés; alkotó kommentrögzítése. A panel ne takarja el teljesen a tartalmat, és lehessen bezárni.

### 4.14 LIVE – nézői felület

**Megjelenés:** a közvetítő képe teljes képernyőn; felül LIVE jelzés, nézőszám és közvetítői profil; bal alsó chatréteg; jobb oldali vagy alsó gyorsműveletek; alul üzenetmező és ajándékbolt megnyitása.  
**Funkciók:** csatlakozás, kilépés, chat, kedvelés/reakció, ajándékküldés, közvetítő követése, LIVE megosztása, hang- és minőségbeállítás, jelentés/tiltás, chat/navigáció panelek mutatása/elrejtése.  
**Követelmény:** a kezelőelemek ne takarják a közvetítő arcát vagy fontos tartalmat; a chat és ajándék-effekt külön rétegként kezelendő.

### 4.15 LIVE – közvetítői stúdió

Kamera/mikrofon kiválasztás, előnézet, LIVE cím és kategória, adatvédelmi beállítás, közvetítés indítása/leállítása, vendégengedélyezés, moderátorok, chatbeállítások, ajándékbeállítások, kapcsolatminőség, nézőszám, rövid statisztikák, megszakadás utáni visszatérés.

### 4.16 LIVE – vendégek és társközvetítők

Meghívás, elfogadás/elutasítás, vendég eltávolítása, mikrofon/kamera állapot, vendéghelyek, moderátor jogosultság. A vendégek számát és a párhuzamos sávszélesség-terhelést a szolgáltató és a terhelési tesztek alapján kell véglegesíteni.

### 4.17 LIVE – moderátori eszközök

Felhasználó némítása, ideiglenes chattiltás, kizárás, jelentés, lassított chat, tiltott szavak, moderátori szerepkör, incidensnapló, közvetítés megszakítása vészhelyzetben. Minden moderációs művelet naplózandó.

### 4.18 Ajándékbolt és ajándékkatalógus

Kategóriák: normál, ritka, epikus, legendás, mitikus. A katalógusban minden ajándékhoz tartozik egyedi grafika/3D- vagy 2D-animáció, ár COIN-ban, animációazonosító, hangazonosító, prioritás, effektidő és előtöltési csomag. A korábbi példák – rózsa, szív, korona, sportautó, rakéta, főnix, galaxis – koncepciók; a végleges katalógus, árak és effektcsomagok külön jóváhagyást igényelnek.

### 4.19 LIVE ajándék – minden nézőnél történő megjelenítés

**Kötelező követelmény:** ha egy ajándékot valaki elküld, az adott LIVE minden csatlakozott nézője ugyanazt az ajándékeseményt kapja meg és lássa. Nem elég, ha csak a közvetítő képernyőjén jelenik meg.

**Eseményfolyamat:**
1. A néző kiválasztja az ajándékot és elküldi.
2. A szerver ellenőrzi a jogosultságot és az aktuális COIN-egyenleget.
3. Egyetlen atomi pénzügyi tranzakció levonja az összeget, és létrehozza az ajándék-tranzakciót.
4. A szerver egy egyedi `gift_event_id`, `room_id`, `sequence`, `server_timestamp` és ütemezett lejátszási idő segítségével eseményt publikál a LIVE privát csatornájára.
5. Minden néző kliens fogadja az eseményt; duplikált eseményazonosító esetén nem játszhatja le újra.
6. A kliens az előtöltött animációt és hangot a szerveridőhöz igazított időpontban indítja.
7. A tranzakció és az esemény tartós naplóban is szerepel, ezért rövid hálózati kiesés után a kliens vissza tudja kérni a kimaradt eseményeket.

**Kötelező technikai védelmek:** jogosultság-ellenőrzés, idempotenciakulcs, duplikációszűrés, szekvenciaszám, privát LIVE-csatorna, újracsatlakozás utáni pótlás, esemény-visszajátszás korlátozott időablakban, spam/árfolyamkorlát, szerveroldali napló.

### 4.20 Egyedi ajándékhang és automatikus LIVE-hangkiemelés

**A felhasználó kérése szerinti működés:** az ajándék hangja nem egy külön, kézzel elindítható lejátszó. A hang automatikusan, abban a pillanatban szólal meg, amikor az ajándékesemény megérkezik a LIVE-ba.

- Minden prémium ajándéknak saját hangkaraktere legyen; például sportautóhoz motorindítás/felpörgés/elhaladás, rakétához hajtómű/kilövés, főnixhez szárnycsapás és mágikus tűzhang, koronához fanfár és csengés, galaxis-ajándékhoz egyedi kozmikus hang.
- A sportautó nem kaphat rakétahangot vagy más, oda nem illő hangot.
- Minden hang saját, egyedi, megfelelő jogtisztaságú vagy saját készítésű hanganyag legyen.
- Az ajándék hangjának indulásakor a néző készülékén a LIVE programhang (közvetítő hangja és a streamben érkező egyéb hang) automatikusan halkuljon; az ajándék hangja kerüljön előtérbe.
- A hanghatás végén a LIVE programhang fokozatosan álljon vissza az előző hangerőre.
- Ez **nézőnként, helyben** történjen, ne a közvetítő mikrofonjába keverve és ne a közös streambe visszaküldve. Így elkerülhető a visszhang, a dupla lejátszás és az audio feedback.
- Ha a közvetítő is hallani szeretné az ajándékhangot, külön helyi monitoringot kaphat; ez a monitoringhang soha nem kerülhet vissza a mikrofon/stream bemenetére.
- Az alapbeállításban az ajándékhang aktív; a felhasználó saját hangerő- és akadálymentességi beállítást kaphat. A készülék némítása és az operációs rendszer hangbeállítása elsőbbséget élvez.
- Több egyidejű ajándéknál prioritáskezelés kell: az események nem torlódhatnak kontrollálatlanul. A kisebb effektek összevonhatók, a magasabb kategória megszakíthat vagy sorba állíthat alacsonyabb prioritású effektet. A mix limiterrel és normalizálással védi a hallást és az audiót a torzítástól.
- Az animáció és a hang egy közös eseményazonosítóhoz és ütemezéshez tartozik.

**Példa ajándék-hangterv:**

| Ajándék | Animációs koncepció | Saját hangkarakter |
|---|---|---|
| Rózsa | lebegő szirmok | lágy csilingelés, finom szélhang |
| Szív | pulzáló szívfény | meleg, rövid szív-energiahang |
| Korona | arany fényrobbanás | királyi fanfár és csengés |
| Sportautó | 3D autó áthaladása | motorindítás, felpörgés, elhaladás |
| Rakéta | kilövés és fénycsóva | hajtómű és kilövési hang |
| Főnix | szárnyak és tűzfény | szárnycsapás, mágikus tűzhang |
| Galaxis | forgó kozmikus kapu | térbeli szintetizált energiahang |

### 4.21 COIN-pénztárca

Megjeleníti a COIN-egyenleget, tranzakciós előzményt, vásárlási csomagokat, jóváírásokat, levonásokat, visszatérítéseket és állapotokat. Minden pénzügyi mozgás szerveroldali, visszakövethető naplóban szerepel.

### 4.22 COIN-vásárlás

A vásárlás az adott platform áruházának szabályai szerinti natív fizetési rendszerrel történjen. Androidon Google Play Billing, iOS-en Apple In-App Purchase integráció szükséges, ahol a szabályok ezt előírják. A vásárlás csak szerveroldali nyugta-/tranzakcióellenőrzés után írhat jóvá COIN-t. A vásárlási árak, csomagok, adók és régiók még nem véglegesek.

### 4.23 Alkotói központ

Megtekintések, követők, interakciók, kapott ajándékok, alkotói bevételek, kifizethető egyenleg, tranzakciók, kifizetési kérelem, azonosítási státusz, riportok és tartalomteljesítmény. A bevétel és a kifizethető összeg külön egyenlegként kezelendő.

### 4.24 Kifizetések

Kifizetési módok, személyazonosság-ellenőrzés, jogosultsági határok, adózási és országonkénti megfelelés, csalásvédelem, kifizetési állapot, sikertelen kifizetés kezelése. A pénzügyi szolgáltató és a jogi feltételek később, piac- és országválasztás után döntendők el.

### 4.25 Privát üzenetek

Beszélgetéslista, új üzenet, szöveg, kép/videó csatolása, üzenetkérelmek, olvasási állapot, némítás, tiltás, jelentés, kéretlen üzenetek szűrése. A pontos MVP-terjedelem – teljes multimédia vagy kezdetben szöveges chat – még jóváhagyandó.

### 4.26 Értesítések

Követés, kedvelés, komment, válasz, megjelölés, új üzenet, LIVE indulása, ajándék, alkotói kifizetés és biztonsági esemény. Kategóriánként kapcsolható, értesítési központtal és push értesítéssel.

### 4.27 Beállítások és nyelv

Fiók, biztonság, adatvédelem, értesítések, lejátszás, hang, ajándékhang, csökkentett mozgás, adatforgalom, megjelenés, nyelv, segítség, fiókletöltés és fióktörlés. A felület kezdeti tervezési nyelve magyar; a német és angol fordításokat külön lokalizációs fájlokban kell kezelni. A végleges alapértelmezett nyelv és induló nyelvlista még döntésre vár.

### 4.28 Moderáció és közösségi biztonság

Felhasználó/tartalom/LIVE/üzenet jelentése, tiltás, némítás, kommentkorlátozás, moderátorok, tiltott szavak, spam és visszaélés elleni védelem, fellebbezés, moderációs előzmények, adminisztrátori napló. A korhatár és kiskorúakra vonatkozó teljes szabályzat külön jóváhagyást és jogi felülvizsgálatot igényel.

### 4.29 Analitika és adminisztráció

Az alkotói analitika a felhasználói app része; a platformüzemeltetői admin egy külön, jogosultságvédett webes kezelőfelület. Adminfunkciók: felhasználók, tartalmak, LIVE szobák, jelentések, ajándéktranzakciók, kifizetési kérelmek, szolgáltatási állapot, csalásjelzések, auditnapló és rendszerbeállítások.

### 4.30 Prémium előfizetés

A korábbi látványterveken megjelent prémium profil/előfizetés későbbi opcionális termékmodul. Nem tekinthető végleges üzleti döntésnek, amíg az előfizetési előnyök, árazás és a felhasználói igény nincs jóváhagyva.

---

## 5. LIVE megbízhatóság és teljesítmény – kiemelt műszaki követelmények

### 5.1 Kép- és hangtovábbítás

A LIVE valós idejű kép/hang rétege WebRTC-alapú, SFU-t használó megoldásra épüljön. A LiveKit React Native SDK lehetséges jelölt; a pontos SDK- és Expo-kompatibilitást a fejlesztés megkezdésekor, rögzített verziókkal ellenőrizni kell.

**Tervezett képességek:**
- adaptív bitrate a hálózat minőségéhez;
- több minőségi réteg, ha a szolgáltató és az eszköz támogatja;
- jitter buffer és csomagvesztés-kezelés;
- automatikus újracsatlakozás;
- kamera/mikrofon állapotfigyelés;
- háttérbe kerülés és hívás/értesítés miatti audio fókuszkezelés;
- echo cancellation, zajcsökkentés és automatikus gain, ahol indokolt;
- képkocka- és hangfolyam-monitorozás;
- nézőszám-növekedéshez terheléses és régiós teszt.

### 5.2 Minőségi célok

Ezek induló mérnöki célértékek, nem minden internetkapcsolatra tett garanciák. A végleges értékeket valós Android-eszközön, több hálózaton és több régióban mért eredmények alapján kell jóváhagyni.

- stabil hálózaton cél: alacsony, lehetőleg 1–2 másodperc körüli vagy annál kisebb végpontok közötti LIVE-késleltetés;
- stabil hálózaton cél: a kép és hang közötti eltérés maradjon érzékelhetően szinkronban; tesztelési küszöbként legfeljebb ±100 ms javasolt;
- hálózatromláskor a minőség csökkenjen először, ne azonnal szakadjon meg a közvetítés;
- újracsatlakozás után a felhasználó érthető állapotjelzést kapjon;
- a LIVE nem mutathat hamis „élő” állapotot, ha a kapcsolat valójában megszakadt.

### 5.3 Mérési és tesztelési esetek

- Wi-Fi jó minőséggel;
- gyenge Wi-Fi;
- mobilhálózat váltása Wi-Fi és mobiladat között;
- 3G/4G/5G ingadozó sávszélességgel;
- csomagvesztés és magas jitter szimulációja;
- bejövő telefonhívás és app háttérbe tétele;
- képernyőzár és visszatérés;
- sok néző egy szobában;
- ajándékesemények közbeni hangterhelés;
- több ajándék egyszerre;
- közvetítő hálózatvesztése és visszatérése.

### 5.4 Ajándékhang-keverés tesztjei

Mérendő és ellenőrizendő:
- ajándékesemény és animáció közötti időeltérés;
- ajándékesemény és hangindítás közötti időeltérés;
- LIVE-hang lehalkulásának és visszaállásának ideje;
- nincs visszhang és nincs kétszeres hang;
- több ajándék esetén helyes prioritás és sorba állítás;
- némított/fejhallgatós/Bluetooth-eszközös használat;
- a felhasználó saját hangbeállításai tiszteletben maradnak;
- a közvetítő ajándékhang-monitoringja nem kerül vissza a streambe.

---

## 6. Moduláris alkalmazás-architektúra

### 6.1 Elvi szabály

Minden funkció külön modulba kerül. A modul belső fájljai csak az adott modul működéséért felelnek. Más modul nem importálhat tetszőleges belső fájlt; kizárólag a modul nyilvános `index.ts` interfészét használhatja.

### 6.2 Tervezett modulok

- `auth` – regisztráció, bejelentkezés, helyreállítás
- `onboarding` – nyelv és érdeklődési kör
- `feed` – Neked és Követések videófolyam
- `video-player` – videólejátszó és előtöltés
- `discovery` – trendek és felfedezés
- `search` – keresés és találatok
- `content-capture` – kamera és felvétel
- `media-upload` – feltöltés és feldolgozás
- `video-editor` – vágás, filterek, effektek, hang, borítókép
- `profiles` – profilok
- `social-graph` – követés/követők
- `interactions` – kedvelés, mentés, komment, megosztás
- `live-directory` – LIVE felfedezés
- `live-viewer` – nézői felület
- `live-studio` – közvetítői felület
- `live-guests` – vendégek és társközvetítés
- `live-chat` – valós idejű chat
- `gift-catalog` – ajándékkatalógus
- `gift-events` – ajándékesemények és kézbesítés
- `gift-effects` – vizuális ajándékanimációk
- `gift-audio` – saját hangok és helyi ducking/mix
- `coins` – virtuális pénzegység szabályai
- `wallet` – pénztárca és ledger nézet
- `purchases` – áruházi vásárlás és nyugtaellenőrzés
- `creator-center` – alkotói bevételek és statisztikák
- `payouts` – kifizetési folyamat
- `messaging` – privát üzenetek
- `notifications` – push és alkalmazáson belüli értesítések
- `settings` – beállítások és lokalizáció
- `moderation` – jelentések, tiltás, moderáció
- `analytics` – felhasználói és platformanalitika
- `premium` – opcionális, később jóváhagyandó előfizetés

### 6.3 Modulon belüli javasolt szerkezet

```text
feature-name/
  screens/
  components/
  hooks/
  services/
  state/
  types/
  styles/
  tests/
  index.ts
```

Nem kötelező minden modulban üres fájlokat létrehozni. Csak azt a fájlt hozzuk létre, amelynek valós felelőssége van. A lényeg a funkcióhatár és a nyilvános interfész, nem a fájlok számának növelése.

### 6.4 Közös réteg

```text
src/
  app-shell/
  design-system/
    tokens/
    typography/
    icons/
    components/
    motion/
  core/
    api-client/
    auth-session/
    event-contracts/
    error-handling/
    logging/
    network-state/
    permissions/
  modules/
  localization/
  tests/
```

A közös réteg nem tartalmazhat egyes funkciók üzleti szabályait. Például a COIN-levonás logikája a pénzügyi backendhez tartozik, nem a megosztott gombkomponenshez.

### 6.5 Modulkommunikáció

- Modulok csak dokumentált szolgáltatáson, eseményen vagy navigációs interfészen keresztül kommunikálnak.
- Nem lehet körkörös import.
- Az eseménynév, adatstruktúra és jogosultság központi szerződésben szerepel.
- Modulonként külön unit teszt; integrációs teszt a modulok közti üzleti folyamatokra.
- A modul belső adatmodellje nem szivároghat ki automatikusan a többi modul felé.

---

## 7. Backend és szolgáltatások – javasolt célarchitektúra

### 7.1 Mobilalkalmazás

**React Native + Expo + TypeScript**, Expo Router alapú navigációval. Az Expo egy kódbázissal támogat Android és iOS alkalmazást. A natív modulokat igénylő funkciók miatt a teljes projektnek fejlesztői buildet kell használnia; az Expo Go csak korai, egyszerű UI-prototípusra alkalmas, nem tekinthető végleges tesztkörnyezetnek.

### 7.2 Fejlesztői build

A LIVE SDK, natív audio/video és egyes médiafunkciók natív kódot igényelhetnek. A projektet ezért Expo development buildre kell előkészíteni, felhőalapú builddel, hogy a fejlesztés számítógép nélkül, telefonról is kezelhető maradjon. A fejlesztői build és a későbbi release build külön profilt használjon.

### 7.3 LIVE szolgáltatás

A LiveKit React Native kliens SDK lehetséges választás WebRTC-alapú hanghoz, videóhoz, adatcsatornához és SFU-kapcsolathoz. A pontos verziót, Expo SDK-val való kompatibilitást, konfigurációt és költségmodellt a prototípus előtt ellenőrizni kell. Az SDK csomagverzióját rögzíteni kell a lockfile-ban.

### 7.4 Backend és adatbázis

Supabase/PostgreSQL lehetséges kiinduló backend:
- Auth – felhasználói hitelesítés;
- PostgreSQL – profilok, tartalmak, kapcsolatok, tranzakciós naplók;
- Storage – képek és kisebb médiafájlok, a teljes videó-infrastruktúra külön mérlegeléssel;
- Realtime Broadcast – alacsony késleltetésű app-események és LIVE ajándékjelzések;
- Edge Functions vagy saját szerver – bizalmas üzleti logika, vásárlásellenőrzés, COIN-tranzakciók.

A biztonságos és skálázható realtime értesítésekhez Broadcast előnyben részesítendő a nagy mennyiségű nyers adatbázis-változás közvetlen kliensoldali figyelésével szemben. Terheléses teszt igazolja, hogy a szolgáltatás alkalmas-e a célzott LIVE nézőszámra; nagy léptéknél külön eseményelosztó infrastruktúra válhat szükségessé.

### 7.5 Videótárolás és feldolgozás

A rövid videókhoz külön médiafolyamat kell: aláírt feltöltési URL, fájl- és méretellenőrzés, transzkódolás, többféle minőség, bélyegkép, CDN-kézbesítés, törlés és jelentéskezelés. Szolgáltatóválasztás (pl. videóplatform/CDN vagy saját objektumtár + transzkódoló) csak költség-, minőség- és adatvédelmi összehasonlítás után történjen.

### 7.6 Fizetés

- Android digitális COIN-vásárlásnál a Google Play Billing irányelveit kell követni.
- iOS digitális COIN-vásárlásnál az Apple In-App Purchase követelményeit kell követni, az aktuális régiós kivételekkel együtt.
- A vásárlás hitelesítése a backend feladata; a kliens soha nem írhatja jóvá magának a COIN-t.
- A vásárolt egyenleg, ajándékozás, visszatérítés és csalásvédelem részletes üzleti szabályokat igényel.

---

## 8. Pénzügyi adatmodell és biztonság

### 8.1 Elválasztott egyenlegek

1. **COIN-egyenleg:** felhasználó által vásárolt vagy szabályosan jóváírt virtuális valuta.
2. **Alkotói bevétel:** ajándékokból/egyéb jóváhagyott bevételi forrásból származó összeg.
3. **Kifizethető egyenleg:** ellenőrzött, kifizetésre jogosult összeg.

Ezek nem keverhetők össze, és nem kezelhetők egyetlen kliensoldali számlálóként.

### 8.2 Tranzakciós szabályok

- A pénzügyi tranzakció legyen atomi.
- Minden művelethez egyedi tranzakcióazonosító és idempotenciakulcs tartozzon.
- A COIN-ledger naplója ne legyen közvetlenül szerkeszthető vagy törölhető.
- A kliens csak a szervertől kapott egyenleget mutathatja.
- Sikertelen esemény esetén a levonás és jóváírás visszafordítása dokumentált folyamat legyen.
- Vásárlási visszatérítés és chargeback kezelése szükséges.
- Minden kifizetési művelet auditnaplóba kerüljön.

### 8.3 Példa ajándék-tranzakció

`purchase_verified → gift_send_requested → wallet_debit_committed → gift_event_created → live_broadcast_published → creator_earning_recorded`

Az esemény publikálása nem történhet meg sikeres pénzügyi tranzakció nélkül. Ugyanaz a kérés újraküldve nem vonhat le újra COIN-t.

---

## 9. LIVE ajándék eseményszerződés – javasolt adatstruktúra

Példa koncepcionális eseményre (nem végleges API-kód):

```json
{
  "event": "gift.sent",
  "event_id": "unique-event-id",
  "room_id": "live-room-id",
  "sequence": 1842,
  "server_timestamp_ms": 0,
  "scheduled_playback_ms": 0,
  "sender_id": "sender-id",
  "creator_id": "creator-id",
  "gift_id": "supercar",
  "quantity": 1,
  "animation_id": "supercar-arrival-v1",
  "sound_id": "supercar-engine-pass-v1",
  "tier": "legendary"
}
```

A `0` időbélyegek helykitöltő példák; éles eseményben a szerver állítja elő. Pénzügyi titkok, vásárlási tokenek és más nézők érzékeny adatai nem kerülhetnek a Broadcast payloadba.

### 9.1 Eseménykezelési szabályok

- A szerveridőhöz szinkronizált kliensütemezés csökkenti a nézők közötti indítási eltérést.
- Az animációk és hangok előtöltendők, legalább a gyakori ajándékcsomagok esetén.
- Minden kliens `event_id` alapján deduplikál.
- `sequence` alapján felismerhető az események sorrendje és az esetleges kimaradás.
- Újracsatlakozás után a kliens a rövid ideig megőrzött tartós ajándékeseményekből pótolja a releváns kimaradást; a régi animációkat nem feltétlenül kell teljes hosszban visszajátszani.
- A kliens hangbeállítása az eseményt megjelenítheti hang nélkül is, de a normál alapbeállításban a hang automatikusan szól.

---

## 10. Adatmodell – fő entitások

Az alábbiak logikai entitások, nem végleges SQL-séma:

- `users`, `profiles`, `profile_settings`
- `follows`, `follow_requests`, `blocks`, `mutes`
- `videos`, `media_assets`, `video_edits`, `drafts`
- `likes`, `comments`, `comment_replies`, `saves`, `shares`
- `hashtags`, `audio_tracks`, `trending_items`
- `live_rooms`, `live_participants`, `live_roles`, `live_chat_messages`
- `gift_catalog`, `gift_events`, `gift_transactions`, `gift_assets`
- `wallets`, `wallet_ledger`, `store_purchases`, `purchase_receipts`
- `creator_earnings`, `payout_accounts`, `payout_requests`, `payout_audit`
- `conversations`, `conversation_members`, `messages`, `message_attachments`
- `notifications`, `notification_preferences`, `push_tokens`
- `reports`, `moderation_actions`, `moderation_appeals`
- `analytics_events`, `creator_daily_metrics`, `admin_audit_log`

Minden tábla jogosultságát és hozzáférését Row Level Security vagy a kiválasztott backend megfelelő szerveroldali hozzáférés-védelme szabályozza.

---

## 11. Biztonság, adatvédelem és moderáció

- A kliensalkalmazásba nem kerülhet backend service-role titok, fizetési titok vagy admin kulcs.
- Privát csatornákhoz hitelesített hozzáférés szükséges.
- Feltöltéshez rövid élettartamú aláírt hozzáférés és szerveroldali fájlellenőrzés kell.
- Fióktörlés és adatexport folyamat szükséges.
- Adatkezelési tájékoztató, felhasználási feltételek és hozzájárulás-kezelés szükséges.
- Jelentés, tiltás, némítás és moderátori beavatkozás minden fontos ponton elérhető legyen.
- Kiskorúak védelme, korhatár, LIVE-hozzáférés, ajándékozás és üzenetküldés szabályai külön termék- és jogi döntést igényelnek.
- A felhasználói tartalmakra vonatkozó közösségi irányelvek, eltávolítási folyamat, panasz/fellebbezés és moderációs audit szükséges.
- EU-s piac esetén GDPR- és releváns digitális szolgáltatási kötelezettségek szakértői ellenőrzése szükséges.

---

## 12. Lokalizáció és akadálymentesség

**Tervezett induló nyelvek:** magyar, német, angol – a végleges lista és alapértelmezett nyelv még jóváhagyandó. Minden szöveg lokalizációs kulcsból érkezzen; nem lehet a feliratokat képernyőnként beégetni.

Támogatandó:
- dinamikus betűméret;
- megfelelő kontraszt;
- képernyőolvasó-címkék;
- csökkentett mozgás;
- ajándékhang némítása vagy csökkentése;
- feliratok és automatikus/alkotói felirat támogatása későbbi modulban;
- jobb- és balkezes használat figyelembevétele;
- rendszer biztonságos képernyőterületeinek tiszteletben tartása.

---

## 13. Hibakezelés és minőségbiztosítás

### 13.1 Fejlesztési kapuk

Semmilyen modul nem tekinthető késznek pusztán attól, hogy a képernyő megjelenik. A kész státuszhoz az alábbiak szükségesek:

1. jóváhagyott képernyőterv;
2. dokumentált funkciólista és állapotok;
3. sikeres és sikertelen útvonalak kezelése;
4. típusellenőrzés;
5. lint és statikus ellenőrzés;
6. unit teszt;
7. integrációs teszt a kapcsolódó modulokkal;
8. Android valós eszközteszt;
9. teljesítmény- és hálózati teszt, ahol releváns;
10. regressziós teszt a korábban elkészült modulokra.

### 13.2 Kötelező build/ellenőrzések

A projektben a verziók rögzítése után:
- Expo környezetdiagnosztika (`npx expo-doctor` vagy az adott SDK aktuális megfelelője);
- TypeScript ellenőrzés (`npx tsc --noEmit`);
- lint;
- unit és integrációs tesztek;
- alkalmazás bundle/build ellenőrzés Androidra;
- fejlesztői build valós telefonon;
- kritikus útvonalak kézi tesztje.

A parancsok pontos szintaxisát és a használt csomagok kompatibilitását az adott Expo SDK verzióhoz kell igazítani.

### 13.3 Függőségkezelés

- Nem telepítünk találomra minden csomagból legfrissebb verziót.
- Expo-hoz tartozó natív csomagokat az Expo által ajánlott kompatibilis verzióval kell telepíteni.
- A `package-lock.json` vagy választott lockfile kötelezően verziókezelés alatt áll.
- Natív modult igénylő csomag hozzáadásakor új development build szükséges lehet.
- A főágba csak ellenőrzött módosítás kerülhet.

### 13.4 Hibák megelőzése

- Nincs körkörös modulfüggőség.
- Nincs duplikált navigációs definíció.
- Nincs nem kezelt aszinkron hiba.
- Nincs végtelen spinner hibaállapot nélkül.
- Nincs kliensoldali pénzügyi jóváírás.
- Nincs publikus LIVE-csatornára kitett privát adat.
- Nincs teszt nélküli módosítás pénzügyi vagy LIVE-eseménykezelő modulban.

---

## 14. Képernyőnkénti látványtervcsomag – kötelező deliverable

A nagy összefoglaló poszterek csak irányt mutatnak. A végleges specifikációhoz különálló, teljes mobilképernyős, jól olvasható látványterv kell minden alábbi elemről:

1. Indítóképernyő
2. Üdvözlőképernyő
3. Regisztráció
4. Bejelentkezés
5. Jelszó-visszaállítás
6. Érdeklődési körök kiválasztása
7. Kezdőlap – Neked
8. Kezdőlap – Követések
9. Videófolyam állapotai (betöltés, hiba, üres)
10. Felfedezés
11. Keresés és keresési találatok
12. Trend/hashtag oldal
13. Alkotói profil
14. Saját profil
15. Követők/követések listája
16. Kommentpanel és válaszok
17. Megosztási panel
18. Létrehozás választómenü
19. Kamera/felvétel
20. Galériás feltöltés
21. Videószerkesztő – idővonal
22. Filterek és effektek
23. Zene/hang kiválasztása
24. Szöveg/felirat szerkesztése
25. Borítókép és publikálás
26. Piszkozatok
27. LIVE felfedezőlista
28. LIVE nézői felület
29. LIVE chat kibontott panel
30. LIVE ajándékpanel
31. LIVE ajándék animációk külön-külön
32. LIVE ajándékhang- és ducking állapot
33. LIVE közvetítői stúdió
34. LIVE vendégmeghívás és vendégkezelés
35. LIVE moderátori panel
36. Ajándékbolt és kategóriák
37. COIN-pénztárca
38. COIN-vásárlás és vásárlási állapotok
39. Tranzakciós előzmények
40. Alkotói központ
41. Kifizetési képernyők
42. Privát üzenetek listája
43. Beszélgetés képernyő
44. Üzenetkérelem
45. Értesítési központ
46. Beállítások főoldal
47. Nyelvválasztás
48. Hang- és ajándékbeállítások
49. Adatvédelem és biztonság
50. Moderációs/jelentési folyamat
51. Adminisztrációs felület
52. Statisztikák és analitika
53. Opcionális prémium előfizetés, ha jóváhagyásra kerül

Minden látványtervhez kell: teljes képernyős nézet, fő állapot, interakciós állapot, betöltési/hibaállapot ahol releváns, valamint a gombok és gesztusok pontos leírása.

---

## 15. Fejlesztési és integrációs sorrend

Ez belső megvalósítási sorrend, nem részleges átadási terv. A felhasználó a kész, integrált első teljes termékcsomagot szeretné megkapni.

1. Termékspecifikáció és minden képernyő jóváhagyása.
2. Design System és alkalmazásváz.
3. Auth, profil, nyelv és beállítások.
4. Feed, videólejátszó, felfedezés és keresés.
5. Kamera, feltöltés és videószerkesztés.
6. Követés, komment, kedvelés, mentés és megosztás.
7. LIVE infrastruktúra és nézői/közvetítői UI.
8. LIVE chat, vendégek és moderáció.
9. Ajándék-tranzakció, minden nézőnek szóló eseménykézbesítés, effekt és hang-ducking.
10. COIN, vásárlás, wallet, alkotói bevétel és kifizetés.
11. Üzenetek, értesítések és analitika.
12. Admin, biztonság, adatvédelem és terhelési tesztek.
13. Teljes regressziós teszt, stabilizálás, build és végleges csomag.

---

## 16. Átadási szabály – felhasználói elvárás

- Nem küldünk apró módosítások miatt külön-külön fájlokat.
- Nem küldünk félkész alkalmazás-ZIP-et.
- Nem küldünk olyan képernyőt, amely a jóváhagyott látványterv helyett egyszerű, fapados helyettesítő.
- A fejlesztés modulonként történhet, de a felhasználói átadás csak az elfogadott teljes funkciókör integrálása után történik.
- Végső átadás előtt a teljes projektet tiszta telepítésből kell buildelni és ellenőrizni.
- Az átadott csomag mellett legyen `README`, telepítési útmutató, környezeti változó-sablon titkok nélkül, build- és tesztelési útmutató, valamint ismert korlátozások listája.

**Kivétel:** jelen Master Specification fájl projekttervezési dokumentum, ezért külön is átadható; nem alkalmazáskód és nem tekintendő félkész alkalmazásverziónak.

---

## 17. Nyitott döntések – nem szabad őket önkényesen lezárni

Az alábbi kérdések még nem kaptak végleges felhasználói jóváhagyást:

1. **Induló platform:** Android először, vagy Android és iOS egyszerre? A cél mindkettő, de az első tesztplatform nincs véglegesítve.
2. **Alapértelmezett nyelv:** magyar, német vagy angol; tervezett első nyelvek: HU/DE/EN.
3. **Korhatár és gyermekvédelmi modell:** 13+, 16+ vagy 18+; LIVE és COIN-funkcióknál különösen fontos.
4. **Privát üzenetek MVP-je:** teljes multimédiás chat vagy először szöveges chat.
5. **LIVE vendégszám:** egyszerre hány vendéget engedünk.
6. **COIN-csomagok és árak:** az eddigi árak csak illusztratív példák.
7. **Alkotói jutalék:** ajándékbevétel megosztása, platformdíj, kifizetési minimum.
8. **Kifizetési szolgáltató és országok:** külön pénzügyi/jogi kiválasztás.
9. **Prémium előfizetés:** legyen-e első kiadásban.
10. **Videó maximális hossza, felbontása és feltöltési limitek:** szolgáltatói költség és technikai próba után.
11. **LIVE ajándék hang-ducking:** pontos csillapítási arány, lecsengési idő és prioritásszabályok eszközteszt alapján.
12. **Média- és LIVE-szolgáltató végleges kiválasztása:** minőség, költség, régiók és skálázhatóság összevetése után.

---

## 18. Kiadás előtti végső elfogadási kritériumok

A VORQYNE első teljes kiadása csak akkor tekinthető átadhatónak, ha:

- a jóváhagyott funkciók mindegyikéhez létezik működő képernyő és backend-folyamat;
- minden menüpont és gomb a tervezett funkciót végzi;
- a videófolyam és a LIVE nem mutat állandó, zavaró navigációt;
- az elrejthető navigáció gesztusai nem zavarják a videólapozást és a chatet;
- a LIVE kép/hang szinkronizált, adaptív és újracsatlakozás-képes;
- ajándékeseményt minden csatlakozott néző megkapja és megjeleníti;
- ajándékonként helyes, egyedi hang szólal meg;
- ajándéknál a LIVE-hang nézőnként halkul és automatikusan visszaáll;
- hang nincs visszaküldve a mikrofon/stream bemenetére;
- a COIN-tranzakciók szerveroldaliak, atomiak és idempotensek;
- a vásárlási és kifizetési folyamatok szabályosak és ellenőrzöttek;
- az adatvédelmi, moderációs és biztonsági alapfolyamatok működnek;
- a típusellenőrzés, lint, tesztek és Android build sikeres;
- valós Android-telefonon végigteszteltük a fő útvonalakat;
- iOS build és eszközteszt is megtörténik az iOS kiadás előtt.

---

## 19. Hivatalos műszaki hivatkozások

A konkrét verziókat és a kompatibilitást a fejlesztés megkezdésekor újra ellenőrizni kell. A következő hivatalos dokumentációk a technológiai döntések kiindulópontjai:

- Expo dokumentáció: https://docs.expo.dev/
- Expo Router: https://docs.expo.dev/router/introduction/
- Expo development build: https://docs.expo.dev/develop/development-builds/introduction/
- Expo FAQ – Expo Go és natív modulok korlátai: https://docs.expo.dev/faq/
- Expo Build: https://docs.expo.dev/build/
- LiveKit React Native SDK: https://docs.livekit.io/reference/client-sdk-react-native/
- Supabase Realtime Broadcast: https://supabase.com/docs/guides/realtime/broadcast
- Supabase Realtime adatbázis-változások és Broadcast: https://supabase.com/docs/guides/realtime/subscribing-to-database-changes
- Google Play fizetési szabályok: https://support.google.com/googleplay/android-developer/answer/9858738
- Apple App Store Review Guidelines: https://developer.apple.com/app-store/review/guidelines/

---

## 20. Záró projektirányelv

A VORQYNE fejlesztésének sorrendje: **először teljes specifikáció → különálló képernyőnkénti látványtervek → funkció- és adatfolyam-jóváhagyás → moduláris fejlesztés → integráció → tesztelés → egyetlen teljes, ellenőrzött alkalmazáscsomag átadása.**

A felhasználó elsődleges elvárásai: prémium, új generációs dizájn; teljes képernyős videó és LIVE; eltüntethető navigáció; minden nézőhöz eljutó látványos ajándék; minden prémium ajándékhoz saját, megfelelő hang; ajándékhangkor automatikusan lehalkuló LIVE-programhang; elkülönített modulok; és csak teljes, tesztelt fejlesztés utáni kódátadás.
