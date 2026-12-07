# VORQYNE – részletes vizuális és UX specifikáció

> Ez a dokumentum a 2026-12-07-én egyeztetett prémium látványterv funkcionális részleteit rögzíti. A bemutatóprofil és a feed illusztrációja nem része a termék arculati követelményeinek; a mintaprofil tulajdonosa **Nagy Ákos (@NagyAkos)**. A VORQYNE nem másolja egyetlen meglévő közösségi platform felületét sem.

## 1. Márka és vizuális rendszer
- Prémium, globális technológiai márkaérzet; sötét, mély éjkék/fekete alap.
- Elsődleges akcentus: elektromos lila és ibolya fény; másodlagos akcentus: cián. Arany csak COIN-értékeknél és kiemelt jutalmaknál.
- A VORQYNE „V” embléma és wordmark következetesen jelenjen meg a belépésnél, felső navigációban, LIVE-kereteken és betöltési állapotokban.
- Finom neon peremfények, üvegszerű rétegek, lekerekített panelek; a tartalom maradjon olvasható, a fényhatás ne menjen a használhatóság rovására.
- Egységes ikoncsalád; ne használjunk Bitcoin-jelet vagy más kriptovaluta-márkajelzést a VORQYNE COIN helyett.
- Animációk rövidek, célirányosak, csökkentett mozgás beállításnál visszafogottak.

## 2. Fő navigáció
Mobilon állandó alsó navigáció: **Kezdőlap · Felfedezés · Létrehozás · LIVE · Profil**. A középső Létrehozás elem vizuálisan kiemelt, de nem takarhatja a tartalmat. A felső sávban márkajelzés, Neked/Követések váltó, keresés és értesítések.

## 3. Képernyők és működés

### 3.1 Indítóképernyő és hitelesítés
- Márkaembléma, VORQYNE wordmark és rövid üzenet: „Create · Connect · Inspire”.
- E-mail/jelszó belépés, regisztráció, jelszó-visszaállítás; hibás mezők és hálózati hibák érthető magyar szöveggel.
- Regisztráció: felhasználónév, e-mail, jelszó, jelszó-megerősítés, feltételek elfogadása; később Google és Apple belépés.
- Betöltés alatt egyértelmű folyamatjelzés, dupla beküldés tiltása.

### 3.2 Személyre szabás
- Érdeklődési körök többes kiválasztása (pl. autók, sport, utazás, technológia, gaming, zene, életmód, család).
- Kiválasztott elemek jól látható állapota; átugorható és később módosítható.
- A választás a feed ajánlásait befolyásolja, nem korlátozza a teljes tartalom elérését.

### 3.3 Videófolyam
- „Neked” és „Követések” feed; teljes képernyős videó, folyamatos függőleges lapozás.
- Jobb oldali műveletsor: követés, kedvelés, hozzászólás, megosztás, ajándékküldés.
- Alul alkotónév, hitelesítési jelzés, leírás, hashtag és hangforrás.
- Videó előtöltés, némítás/hangerő, szüneteltetés; a kezelőelemek nem fedhetik el tartósan a fontos tartalmat.
- Üres feed, betöltési hiba és offline állapot külön kezelve.

### 3.4 Felfedezés és keresés
- Keresés videóra, felhasználóra és hashtagre.
- Felfedező csempék: Trendek, Hashtagek, Alkotók, LIVE.
- Aktuális trendek és népszerű alkotók; keresési előzmények törölhetők.

### 3.5 Tartalom létrehozása és szerkesztése
- Források: kamera, galéria/fotók, többképes poszt, LIVE indítása, videószerkesztő.
- Szerkesztő: vágás, zene, effektek, filterek, szöveg, matricák; előnézet és mentés.
- Feltöltésnél folyamatjelző, megszakítás/újrapróbálás, felirat és adatvédelmi beállítás.
- Csak a felhasználó által kiválasztott tartalom publikálható; a piszkozatok külön listában maradnak.

### 3.6 LIVE – nézői felület
- Élő státusz, nézőszám, streamelő profilja, chat és ajándékküldés.
- Chat üzenetek, moderátori műveletek, nézői reakciók; a chat nem takarhatja ki a stream fő képét.
- Kapcsolatvesztéskor automatikus újracsatlakozás és egyértelmű állapotjelzés.
- A késleltetésre WebRTC/LiveKit alapú megoldás és valós terhelési teszt szükséges; a „lag nélküli” működés nem ígérhető teszt nélkül.

### 3.7 LIVE – közvetítői stúdió
- Kamera- és mikrofonválasztás, cím, kategória, vendégek engedélyezése, moderátorok.
- LIVE indítása/leállítása, nézőszám és állapot; kamera/mikrofon némítása.
- Hálózati minőség jelzése és visszacsatlakozás.

### 3.8 Ajándékbolt és ajándékeffektek
- Kategóriák: Népszerű, Prémium, Epikus, Legendás.
- Minden ajándéknál egyedi ikon, név, COIN-ár, animáció és saját hang.
- Példák: Rózsa, Szív, Kristály, Sportautó, Rakéta, Főnix, Korona, Galaxis.
- Ajándék küldése előtt címzett és költség megerősítése; elégtelen egyenlegnél COIN-vásárlás felajánlása.
- A LIVE ajándék animációja minden nézőnél szinkronban jelenjen meg. Az ajándék hangja rövid időre előtérbe kerül: a stream hangja automatikusan halkul, majd fokozatosan visszaáll. Némított eszközön ne szólaljon meg kényszerített hang.
- A hangok és animációk saját vagy licencelt tartalmak legyenek.

### 3.9 COIN pénztárca és vásárlás
- Egyenleg VORQYNE COIN jelöléssel, nem Bitcoin-logóval.
- Csomagok és árak, vásárlási előzmények, tranzakciós állapot.
- Valódi pénzes vásárlás csak Google Play Billing / Apple In-App Purchase és szerveroldali nyugtaellenőrzés után írhat jóvá COIN-t.
- A kliens nem módosíthat egyenleget; a küldés és jóváírás szerveroldali, naplózott tranzakció.
- Vásárlás-visszaállítás, függőben lévő és sikertelen fizetés kezelése.

### 3.10 Alkotói központ
- Bruttó/elszámolt bevétel és kifizethető egyenleg külön megjelenítve.
- Kifizetés kérése, statisztikák, ajándék-előzmények, előfizetők, bevételi jelentés.
- Kifizetés előtt személyazonosság-, adózási és országfüggő ellenőrzés szükséges; a képernyő nem mutathat tesztadatot valós bevételként.

### 3.11 Profil
- Profilkép, név, felhasználónév, bemutatkozás, követők/követések és kedvelések.
- Profil szerkesztése, videók, kedvencek, mentett tartalmak.
- Saját profilnál privát beállítások; más profilján követés és üzenetküldés.
- A demó alkotó neve **Nagy Ákos**, felhasználóneve **@NagyAkos**; a végleges profiladat a bejelentkezett fiókból jöjjön.

### 3.12 Üzenetek
- Beszélgetések és üzenetkérelmek külön füleken.
- Olvasatlan jelzés, időbélyeg, médiaelőnézet, üzenetküldés és jelentés/tiltás.
- Adatvédelmi beállítások szabályozzák, ki írhat üzenetet.

### 3.13 Beállítások
- Fiók és biztonság, adatvédelem, értesítések, tartalombeállítások, nyelv, megjelenés, kisegítő lehetőségek.
- Sötét téma alapértelmezett; magyar és német nyelv induláskor, további nyelvek bővíthetők.
- Kétlépcsős védelem és aktív munkamenetek kezelése.

### 3.14 Értesítések
- Összes, Követés, Ajándékok és LIVE kategóriák.
- Értesítésre koppintva a releváns profilra, videóra vagy LIVE-ra navigálás.
- Push értesítés engedélyezés és kategóriánkénti szabályozás.

### 3.15 Moderáció és biztonság
- Jelentések, tartalomkezelés, felhasználókezelés, LIVE-felügyelet, közösségi irányelvek.
- Tiltás, némítás, korlátozás, jelentés; átlátható visszajelzés a felhasználónak.
- Moderátori jogosultság szerveroldali ellenőrzése és auditnapló.

### 3.16 Statisztikák
- 7/30/90 napos időszakválasztó.
- Megtekintések, követők, interakciók, bevétel; grafikonok és összehasonlítás.
- Csak tényleges backend-adatok jelenhetnek meg, demóadat egyértelműen DEMÓ címkével.

### 3.17 VORQYNE Premium
- Reklámmentes élmény, exkluzív ajándékok, prémium effektek, nagyobb feltöltési keret, kiemelt profil és speciális statisztikák.
- Előfizetési feltételek, ár, megújulás és lemondás világos feltüntetése.

## 4. Nem funkcionális követelmények
- Android és iOS támogatás, mobilon kényelmes érintési célméretek.
- GDPR-kompatibilis adatkezelés, titkosított adatátvitel, RLS és szerveroldali jogosultság-ellenőrzés.
- Gyors indulás, képek/videók optimalizálása, lapozás és cache; gyenge hálózaton is értelmes állapotjelzések.
- Akadálymentes kontraszt, dinamikus betűméret és csökkentett animáció.
- Minden képernyőn loading, empty, error, success és offline állapot.
- A látványtervben szereplő 20 funkciócsoport következetes, közös designrendszerből épüljön fel; ne legyenek működés nélküli díszgombok.

## 5. Készültségi szabály
A látványterv nem jelenti azt, hogy minden háttérfunkció már működik. Külön kell jelölni a kész UI-t, a backendhez kötött működést, a külső szolgáltatást igénylő funkciót és a teszteletlen részt. Élesnek csak sikeres készülékes és szerveroldali teszt után nevezhető.
