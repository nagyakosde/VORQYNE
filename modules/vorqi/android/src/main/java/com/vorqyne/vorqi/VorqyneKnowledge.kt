package com.vorqyne.vorqi

/**
 * Offline VORQYNE-tudásbázis az AI Segédhez.
 *
 * Minden bejegyzés egy témakör teljes, felhasználónak vállalható tudása.
 * A végső választ mindig a helyi AI-modell fogalmazza szabadon ebből a
 * kontextusból; itt nincsenek rögzített sablonválaszok.
 *
 * Állapotjelzés minden bejegyzésben:
 * - "kész": visszaigazoltan működik
 * - "tesztelés alatt": beépült, de még ellenőrzés/visszaigazolás alatt áll
 * - "tervezett": még nem elérhető, hamarosan érkezik
 *
 * Titok, kulcs, személyes adat, belső verzió/OTA-szám és fejlesztői részlet
 * szándékosan nincs benne.
 */
data class KnowledgeEntry(
    val id: String,
    val title: String,
    val keywords: List<String>,
    val status: String,
    val content: String
)

object VorqyneKnowledge {

    val entries: List<KnowledgeEntry> = listOf(
        KnowledgeEntry(
            id = "mi-a-vorqyne",
            title = "Mi a VORQYNE",
            keywords = listOf(
                "vorqyne", "mi ez", "mi az", "alkalmazas", "app", "tiktok",
                "kozosseg", "video", "live", "elo", "slogan", "szlogen", "logo",
                "szarnyas v", "miben mas", "kulonbseg"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE egy TikTokhoz hasonló, de egyedi tervezésű közösségi " +
                "alkalmazás sötét, futurisztikus, neon rózsaszín-lila-kék világgal. " +
                "A fókusz a videókon, az élő közvetítésen (LIVE) és a közösségen van. " +
                "Szlogenje: CREATE · CONNECT · INSPIRE, termékszlogenje: YOUR WORLD. " +
                "YOUR STAGE. Az egyetlen logója a szárnyas V. Jelenleg Androidon, " +
                "tesztelési szakaszban érhető el; a funkciók egy része még tesztelés " +
                "alatt áll, ezért előfordulhatnak hibák és változások."
        ),
        KnowledgeEntry(
            id = "regisztracio-bejelentkezes",
            title = "Regisztráció és bejelentkezés",
            keywords = listOf(
                "regisztracio", "regisztralni", "fiok", "bejelentkezes", "belepes",
                "jelszo", "elfelejtettem", "azonosito", "beleptet", "kijelentkezes",
                "automatikus belepes", "adatok megjegyzese", "uj fiok", "sign up",
                "login", "korcsoport", "valodi nev"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE-ba fiókkal lehet belépni: regisztrációnál felhasználónevet, " +
                "jelszót és korcsoportot kell megadni, és privát valódi nevet is kér az " +
                "app, ami nem jelenik meg másoknak. Hibás azonosító vagy jelszó esetén " +
                "hibaüzenet jelenik meg; három téves próbálkozás után jelszó-visszaállító " +
                "e-mail érkezik. Az „Adatok megjegyzése” és az automatikus belépés " +
                "beállítható, utóbbi a Beállítások biztonsági részében visszavonható. " +
                "Ha nem tudsz belépni: ellenőrizd a felhasználónevet és a jelszót, " +
                "az internetkapcsolatot, és használd a jelszó-visszaállítást. " +
                "A 16 év alattiak nem regisztrálhatnak (lásd korhatár témakör)."
        ),
        KnowledgeEntry(
            id = "profil-profilkep",
            title = "Profil és profilkép",
            keywords = listOf(
                "profil", "profilkep", "avatar", "kep csere", "felhasznalonev",
                "bio", "bemutatkozas", "profil szerkesztes", "kovetok", "kovetettek",
                "sajat videok", "pipa", "ellenorzott"
            ),
            status = "tesztelés alatt",
            content = "A Profil oldalon látszanak a feltöltött videóid, a profilképed és " +
                "a felhasználóneved; a további lehetőségek a jobb felső lenyitható " +
                "Profil menüben vannak. A profilképed feltöltött fotó lehet, amit a " +
                "választott profilkép-kereted díszít mindenhol, ahol a profilképed " +
                "megjelenik. Az alsó navigáció jobb alsó gombja mindig a Profil. " +
                "A profilfelület kinézete még finomítás alatt áll."
        ),
        KnowledgeEntry(
            id = "keretek",
            title = "Profilkép-keretek",
            keywords = listOf(
                "keret", "frame", "profilkeret", "langorveny", "premium keret",
                "keret csere", "keret vasarlas", "keret valtas", "neon kristaly",
                "fenykorona", "csillagaura", "gyongyhullam", "kristaly korona",
                "tuzgyuru", "jegkristaly"
            ),
            status = "tesztelés alatt",
            content = "A profilkép-keretek a profilképed köré kerülő díszes, animált " +
                "keretek, amelyek mindenhol látszanak, ahol a profilképed megjelenik. " +
                "Négy csoportban érhetők el, VORQYNE COIN-ért vásárolhatók meg, és a " +
                "megvásárolt keret a fiókodhoz kötődik. Keretnevek például: Neon " +
                "Kristály, Rózsaszín Fénykorona, Lila Csillagaura, Kék Gyöngyhullám, " +
                "Kristály Korona, Tűzgyűrű, Lángörvény, Jégkristály Korona. A lángos " +
                "prémium keret, a Lángörvény már elérhető; több keret gazdagon " +
                "díszített új dizájnja még készül. A pontos árakat a keretek listája " +
                "mutatja az appban; árat ne találj ki. Keretet a profilodnál tudsz " +
                "kiválasztani és váltani a megvásárolt kereteid közül."
        ),
        KnowledgeEntry(
            id = "feed",
            title = "Feed: Neked, Követed, Trending",
            keywords = listOf(
                "feed", "neked", "koveted", "trending", "fooldal", "ajanlas",
                "szemelyre szabott", "lapozas", "video nezese", "kedveles", "like",
                "dupla koppintas"
            ),
            status = "tesztelés alatt",
            content = "A Főoldalon három feed közül választhatsz: Neked (személyre szabott " +
                "ajánlás), Követed (csak azok videói, akiket követsz) és Trending " +
                "(kedvelések, kommentek és megtekintések alapján népszerű videók). " +
                "Videóra koppintva megállíthatod és elindíthatod, dupla koppintással " +
                "kedvelheted. Feed váltásakor a hang megáll. Az alsó navigáció: " +
                "Főoldal, Felfedezés, +, Videók, Profil."
        ),
        KnowledgeEntry(
            id = "felfedezes-elo-most",
            title = "Felfedezés és Élő most",
            keywords = listOf(
                "felfedezes", "fedezd fel", "elo most", "live lista", "elo adasok",
                "kereses", "nyeremenyjatek", "szerencsekerek belepo"
            ),
            status = "tesztelés alatt",
            content = "A Felfedezés oldalon új tartalmakat és élő adásokat találsz. " +
                "A „Fedezd fel” gomb az Élő most oldalt nyitja, ahol az éppen futó " +
                "LIVE-ok rácsban látszanak, soronként legfeljebb kettő. Innen a " +
                "szerencsekerék „Nyereményjáték” belépője is elérhető. A Felfedezés " +
                "oldal még tesztelés és finomítás alatt áll."
        ),
        KnowledgeEntry(
            id = "videofeltoltes",
            title = "Videófeltöltés és Videók oldal",
            keywords = listOf(
                "feltoltes", "feltolteni", "video feltoltes", "uj video", "plusz gomb",
                "videok oldal", "sajat videok", "mentett videok", "nem tudok feltolteni",
                "feltoltesi hiba", "kamera", "rogzites"
            ),
            status = "tesztelés alatt",
            content = "Új videót az alsó navigáció középső + gombjával tölthetsz fel. " +
                "A Videók külön oldalon kiemelt videó, kereső és kétoszlopos videórács " +
                "van Neked/Követed/Trending/Mentett fülekkel. Ha nem sikerül a " +
                "feltöltés: ellenőrizd az internetkapcsolatot (lehetőleg Wi-Fi), " +
                "a tárhelyet, és próbáld újra; nagy fájl mobilneten lassú lehet. " +
                "A feltöltött videóid a Profilodon jelennek meg."
        ),
        KnowledgeEntry(
            id = "live-inditas",
            title = "LIVE indítása",
            keywords = listOf(
                "live inditas", "liveot inditani", "elo inditas", "kozvetites",
                "stream", "elozo", "kamera", "mikrofon", "kameravaltas",
                "hany eves kortol live", "live feltetel",
                "nem indul a live", "live nem indul", "nem indul a lajv",
                "lajv nem indul", "live inditasi hiba"
            ),
            status = "tesztelés alatt",
            content = "Élő közvetítést (LIVE) 18 éves kortól lehet indítani. Élőzőként " +
                "kezelheted a mikrofont, a kamerát, válthatsz kamerát, megoszthatod " +
                "az adást, hívhatsz vendégeket, moderálhatsz, láthatod a statisztikát " +
                "és a kapott ajándékokat, és befejezheted az adást. A profilképed, " +
                "neved és felhasználóneved bal fent látszik a nézőknek. Ha kilépsz " +
                "élőzőként, az adás azonnal véget ér. Gyenge internetnél az adás " +
                "szünetelhet, erről a nézők jelzést kapnak."
        ),
        KnowledgeEntry(
            id = "live-nezes-vendegek",
            title = "LIVE nézése, vendégek, minimalizált LIVE",
            keywords = listOf(
                "live nezes", "elo nezes", "vendeg", "vendegek", "meghivas",
                "minimalizalt", "lebegő ablak", "kis ablak", "top ranglista",
                "nezok", "csatlakozas livehoz"
            ),
            status = "tesztelés alatt",
            content = "LIVE nézésekor láthatod a közvetítő profilját, a TOP ranglistát, " +
                "küldhetsz ajándékot, és a „Több” menüben további lehetőségek vannak. " +
                "Az élőző legfeljebb 6 vendéget hívhat be kamerával és mikrofonnal; " +
                "a képernyő a résztvevők között oszlik meg. A vendégmeghívás " +
                "elfogadásának teljes bekötése még tesztelés alatt áll. A LIVE " +
                "minimalizálható lebegő ablakba: vissza gombbal kicsinyíthető, " +
                "X-szel bezárható, koppintásra újra nagyítható; ez még ellenőrzés " +
                "alatt áll."
        ),
        KnowledgeEntry(
            id = "moderacio",
            title = "Moderáció LIVE-ban",
            keywords = listOf(
                "moderacio", "moderator", "nemitas", "kitiltas", "ban", "mute",
                "zavaro nezo", "kidobas", "live szabalyok"
            ),
            status = "tesztelés alatt",
            content = "Az élőző moderátort nevezhet ki a LIVE-jában. A moderátor 24 órára " +
                "némíthatja a zavaró nézőt; a kitiltás fokozódik: 24 óra, majd 1 hét, " +
                "majd 1 hónap és tovább. A moderáció éles működése még tesztelés " +
                "alatt áll. Sértő tartalmat jelenteni is lehet (lásd jelentés témakör)."
        ),
        KnowledgeEntry(
            id = "komment-uzenet-megosztas",
            title = "Komment, privát üzenet, megosztás",
            keywords = listOf(
                "komment", "hozzaszolas", "privat uzenet", "uzenet", "chat",
                "megosztas", "video megosztas", "share", "valasz kommentre", "komment torlese",
                "komment modositasa"
            ),
            status = "tesztelés alatt",
            content = "Videókhoz kommentelhetsz, a saját kommentedet módosíthatod és " +
                "törölheted, válaszolhatsz más kommentjére, és jelentheted a sértő " +
                "kommentet. Privát üzenetet csevegőbuborékos felületen küldhetsz. " +
                "Videót és LIVE-ot a megosztópanellel oszthatsz meg. A kommentek " +
                "fordítása még készül (lásd nyelvek témakör)."
        ),
        KnowledgeEntry(
            id = "jelentes-biztonsag",
            title = "Jelentés, panasz, biztonság",
            keywords = listOf(
                "jelentes", "panasz", "biztonsag", "serto tartalom", "zaklatas",
                "report", "letiltas", "fellebbezes", "moderacios dontes"
            ),
            status = "tesztelés alatt",
            content = "Sértő videót, kommentet vagy felhasználót jelenteni lehet; az " +
                "„Egyéb” kategóriánál kötelező szövegesen leírni az okot. A " +
                "jelentéseket a moderáció vizsgálja. A moderációs döntések elleni " +
                "fellebbezés felülete még készül. Soha ne add meg a jelszavadat " +
                "senkinek; a VORQYNE csapata nem kéri el."
        ),
        KnowledgeEntry(
            id = "live-ajandekok",
            title = "LIVE ajándékok",
            keywords = listOf(
                "ajandek", "gift", "aether", "prisma", "ignis", "velocity",
                "noctis", "nexus", "kombo", "ajandek kuldes", "ajandek ara",
                "mennyi coin ajandek", "animacio ajandek"
            ),
            status = "tesztelés alatt",
            content = "LIVE közben hat prémium animált ajándék küldhető: AETHER, PRISMA, " +
                "IGNIS, VELOCITY, NOCTIS és NEXUS. Mindegyik COIN-ba kerül (valódi " +
                "pénzbeli COIN, lásd a két COIN-rendszer témakört), és ×1, ×3 vagy ×5 " +
                "kombóban is küldhető. A pontos árakat az ajándékpanel mutatja az " +
                "appban; árat ne találj ki, irányítsd a felhasználót az ajándékpanelhez. " +
                "Sikeres küldés után a panel bezárul, de a kiválasztott ajándék és a " +
                "mennyiség megmarad a gyors kombóküldéshez. Ajándékot küldeni és " +
                "valódi pénzes COIN-t használni 18 éves kortól lehet."
        ),
        KnowledgeEntry(
            id = "ket-coin-rendszer",
            title = "A két külön COIN-rendszer",
            keywords = listOf(
                "coin", "erme", "penz", "vorqyne coin", "ket coin", "kulonbseg coin",
                "valodi penz", "ingyen coin", "coin vasarlas", "egyenleg"
            ),
            status = "tesztelés alatt",
            content = "Két külön coinrendszer van, nem keverhetők össze. 1) A LIVE " +
                "ajándékok COIN-ja valódi pénzbeli értékű, 18 éves kortól használható. " +
                "2) A VORQYNE COIN-nak nincs pénzbeli értéke: profilkép-keretekre, " +
                "szerencsekerékre és játékokra való. VORQYNE COIN-t például a " +
                "szerencsekerékkel és GEMSTORM győzelemmel lehet szerezni. " +
                "A VORQYNE COIN nem váltható pénzre."
        ),
        KnowledgeEntry(
            id = "szerencsekerek",
            title = "Szerencsekerék",
            keywords = listOf(
                "szerencsekerek", "kerek", "porgetes", "porgethetem", "nyeremenyjatek",
                "ingyen porgetes", "24 ora", "visszaszamlalo", "mikor porgethetem ujra"
            ),
            status = "tesztelés alatt",
            content = "A szerencsekerék 24 óránként egyszer ingyen pörgethető; a " +
                "következő ingyenes pörgetésig visszaszámláló mutatja a hátralévő " +
                "időt. Nyerhető 1, 3 vagy 5 VORQYNE COIN, illetve modern vagy " +
                "prémium profilkép-keret. A nyerési esélyek nem nyilvánosak. " +
                "A kerék a Felfedezés oldal „Nyereményjáték” belépőjéről érhető el. " +
                "A prémium kinézetű kerék új dizájnja még készül."
        ),
        KnowledgeEntry(
            id = "gemstorm",
            title = "VORQYNE GEMSTORM játék",
            keywords = listOf(
                "gemstorm", "jatek", "koparosito", "parbaj", "gyemant", "bot",
                "ellenfel", "fordulo", "gyoztes", "tet", "booster", "match"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE GEMSTORM kőpárosító párbajjáték. Bot nincs: pontosan " +
                "2 valódi játékos játszik, véletlenszerű párosítással a várakozók " +
                "közül, és sok párbaj futhat egyszerre. Nincs tét. A játék 5 " +
                "fordulóból áll, aki több pontot szerez, az nyer; a győztes fix " +
                "10 VORQYNE COIN-t kap, döntetlennél nincs coinmozgás. A játékos " +
                "profilképe a megvásárolt keretével automatikusan megjelenik. " +
                "A boosterek (segítő eszközök) még nem elérhetők, készülnek. " +
                "Más játékok jelenleg nem érhetők el, csak a GEMSTORM."
        ),
        KnowledgeEntry(
            id = "webshop-alapok",
            title = "Webshop: hol található, kategóriák, termékoldal",
            keywords = listOf(
                "webshop", "bolt", "shop", "aruhaz", "hol van a bolt",
                "kategoriak", "ruhazat", "cipo", "ajandektargyak", "matrica",
                "kereses bolt", "termekoldal", "kepek lapozasa", "kep nagyitas",
                "szin valasztas", "termek kepek"
            ),
            status = "tervezett",
            content = "A VORQYNE Webshop az appban készül, saját márkás boltként, " +
                "„YOUR WORLD. YOUR STAGE.” szlogennel. Kategóriái: Ruházat, Cipő, " +
                "Ajándéktárgyak és Matrica. A boltban keresés is van, kategóriánként " +
                "„Fedezd fel” gombbal nagyobb katalógus nyílik. Termékre kattintva " +
                "termékoldal nyílik méret- és darabszám-választással, a termékképek " +
                "lapozhatók és teljes képernyősen nagyíthatók. Fontos: mindig csak " +
                "a kiválasztott színhez tartozó képek lapozhatók, termékkeveredés " +
                "nélkül. A bolt jelenleg tesztelés és előkészítés alatt áll: éles " +
                "fizetés és rendelés még nem indult, vásárolni még nem lehet."
        ),
        KnowledgeEntry(
            id = "webshop-termekek-meretek",
            title = "Webshop termékek, színek, méretek, kosár",
            keywords = listOf(
                "polo", "kapucnis", "pulover", "cipo", "bogre", "sapka", "matrica",
                "telefontok", "szinek", "eu meret", "cipomeret", "bogre ml",
                "mililiter", "darabszam", "kosarba", "kosaram", "kosar szerkesztes",
                "vegosszeg", "mentett kosar", "mekkora a bogre"
            ),
            status = "tervezett",
            content = "A webshop termékei között póló, kapucnis pulóver, többféle cipő, " +
                "bögre, sapka, telefontok és matrica szerepel a szárnyas V logóval, " +
                "több színben. A ruhaméretek EU méretek, a cipőméretek EU méretben " +
                "vannak megadva, a bögre űrtartalma ml-ben szerepel (például 325, " +
                "443 és 591 ml). Termékoldalon méret és darabszám választható, a " +
                "termék kosárba tehető. A „Kosaram” oldalon a kosár szerkeszthető " +
                "és törölhető, a végösszeg látszik, a kosár mentve marad. Pontos " +
                "árat és készletet ne találj ki: azok a termékoldalon lesznek " +
                "láthatók az éles induláskor."
        ),
        KnowledgeEntry(
            id = "rendeles-menete",
            title = "Rendelés menete",
            keywords = listOf(
                "rendeles", "rendelni", "hogyan rendelek", "rendeles menete",
                "szallitasi adatok", "cim megadasa", "visszaigazolas",
                "rendeles allapota", "rendeles kovetes", "hol latom a rendelesem",
                "leadhato rendeles", "megrendeles"
            ),
            status = "tervezett",
            content = "Éles rendelés jelenleg még nem adható le, ezért " +
                "követhető rendelés sincs. A tervezett rendelési menet: termék " +
                "kiválasztása, méret és szín beállítása, kosárba tétel, a Kosaram " +
                "ellenőrzése, szállítási adatok megadása, fizetés, majd " +
                "rendelés-visszaigazolás. A rendelés állapota az induláskor az " +
                "appban lesz látható a végleges feltételekkel együtt. Addig ne " +
                "állítsd, hogy most valódi rendelés leadható."
        ),
        KnowledgeEntry(
            id = "szallitas",
            title = "Szállítás: országok, idő, díj, nyomkövetés",
            keywords = listOf(
                "szallitas", "szallitasi ido", "szallitasi dij", "mennyibe kerul a szallitas",
                "hany nap alatt erkezik", "nyomkovetes", "csomag", "kiszallitas",
                "szallitasi orszagok", "europa szallitas", "gyartasi ido",
                "mikor erkezik meg"
            ),
            status = "tervezett",
            content = "A termékek európai print-on-demand gyártókkal készülnek, vagyis " +
                "a gyártás a rendelés után indul, ezért a teljes idő gyártási és " +
                "szállítási időből áll össze. A szállítási országok, a pontos " +
                "gyártási és szállítási idő, a szállítási díj és a nyomkövetés " +
                "végleges feltételei még előkészítés alatt állnak: ezeket ne találj " +
                "ki, az éles induláskor a termékoldalon és rendeléskor lesznek " +
                "láthatók. Jelenleg éles rendelés és szállítás még nincs."
        ),
        KnowledgeEntry(
            id = "visszakuldes-panasz",
            title = "Méretcsere, visszaküldés, hibás termék, panasz",
            keywords = listOf(
                "visszakuldes", "vissza tudom kuldeni", "meretcsere", "elallas",
                "visszaterites", "lemondas", "rendeles modositasa", "hibas termek",
                "serult", "lyukas", "rossz meret", "rossz szin", "panasz",
                "ugyfelszolgalat", "nem jo a meret", "garancia"
            ),
            status = "tervezett",
            content = "Mivel éles eladás még nem indult, visszaküldési határidő, " +
                "elállási és visszatérítési feltétel, valamint garancia még nincs " +
                "véglegesítve: ezeket ne találj ki. Az éles induláskor a végleges " +
                "feltételek a boltban és rendeléskor lesznek láthatók, beleértve a " +
                "méretcserét, a hibás, sérült vagy lyukas termék, a rossz méret " +
                "vagy szín, valamint a lekopó vagy hibás matrica kezelését és a " +
                "panaszügyintézést. A cél az, hogy a termékek minősége olyan legyen, " +
                "hogy ne kelljen lyukasan érkező terméket vagy idő előtt lekopó " +
                "matricát visszaküldeni."
        ),
        KnowledgeEntry(
            id = "arak-minoseg-matrica",
            title = "Árak, akciók, minőség, matrica használata",
            keywords = listOf(
                "ar", "arak", "akcio", "kupon", "kedvezmeny", "keszlet",
                "print on demand", "minoseg", "anyag", "mosas", "apolas",
                "matrica kulteri", "autos matrica", "felragasztas", "birja a mosast",
                "logo valtozatlan", "szarnyas v termek"
            ),
            status = "tervezett",
            content = "A termékek print-on-demand módon készülnek: a gyártás rendelés " +
                "után indul. Pontos árat, akciót, kupont és készletet ne találj ki; " +
                "azok az éles induláskor a termékoldalon lesznek láthatók. Minden " +
                "terméken ugyanaz a szárnyas V logó szerepel változtatás nélkül. " +
                "Az autós matrica kültéri használatra készül, logóformára vágva, " +
                "háttér nélkül csak a logóval; a felragasztás és az ápolás/mosás " +
                "pontos útmutatója a termékoldalon lesz elérhető az éles induláskor. " +
                "Anyagösszetételt és mosási hőfokot ne találj ki."
        ),
        KnowledgeEntry(
            id = "fizetes-szamla",
            title = "Fizetés, számla, vásárlás fiókkal",
            keywords = listOf(
                "fizetes", "kartyaval", "bankkartya", "fizetesi mod", "szamla",
                "nyugta", "fiok nelkul", "bejelentkezett vasarlas",
                "biztonsagos fizetes", "adatvedelem bolt"
            ),
            status = "tervezett",
            content = "Éles fizetés jelenleg még nincs, a fizetési módok végleges " +
                "feltételei előkészítés alatt állnak: fizetési módot (például " +
                "bankkártya) ne ígérj biztosként. Az éles induláskor a biztonságos " +
                "fizetés, a számla/nyugta és az adatkezelés feltételei a boltban " +
                "és rendeléskor lesznek láthatók. A vásárláshoz a VORQYNE-fiók " +
                "használata a tervezett út; fiók nélküli vásárlásról nincs " +
                "végleges döntés, ezt ne állítsd biztosként."
        ),
        KnowledgeEntry(
            id = "nyelvek-forditas",
            title = "Nyelvek és fordítás",
            keywords = listOf(
                "nyelv", "nyelvek", "forditas", "magyar nyelv", "angol", "nemet",
                "32 nyelv", "telefon nyelve", "felirat forditas", "chat forditas",
                "elo forditas"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE 32 európai nyelvet támogat alapjaiban, és felismeri a " +
                "telefon nyelvét. A feed feliratai mind a 32 nyelven lefordulnak. " +
                "A többi képernyő, a feliratok és a chat/komment fordítása még " +
                "készül ellenőrzött fordításokkal. Az élő fordítás terve: előbb LIVE " +
                "felirat és chat/komment fordítása, később hangfordítás; ez még " +
                "nem elérhető. Nyelvet a Beállítások Nyelv menüjében lehet váltani."
        ),
        KnowledgeEntry(
            id = "korhatar",
            title = "Korhatár és életkor-ellenőrzés",
            keywords = listOf(
                "korhatar", "hany eves", "eletkor", "16 ev", "18 ev", "kiskoru",
                "kai", "kor ellenorzes", "gyerek", "fiatal"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE általános használata 16 éves kortól engedélyezett. " +
                "LIVE indítása és valódi pénzes COIN használata 18 éves kortól " +
                "lehetséges. Az életkor-ellenőrzés a Kai by k-ID ingyenes " +
                "megoldásával készül. Regisztrációnál korcsoportot kell megadni; " +
                "aki korábban regisztrált, annak a Beállítások „Jóllét és védelem” " +
                "részében kell korcsoportot állítania, különben a 18+-os funkciók " +
                "blokkolva maradnak. 16 év alatt nem lehet regisztrálni."
        ),
        KnowledgeEntry(
            id = "adatvedelem",
            title = "Adatvédelem és valódi név",
            keywords = listOf(
                "adatvedelem", "valodi nev", "szemelyes adat", "lakcim", "gdpr",
                "fiok torlese", "adatexport", "privat profil", "ki latja"
            ),
            status = "tesztelés alatt",
            content = "Regisztrációkor privát valódi nevet kér az app, ami nem jelenik " +
                "meg másoknak; lakcímet nem kér. A 16-17 évesek profilja privát. " +
                "A fióktörlés és adatexport felülete még készül. A jóllét-beállítások " +
                "között képernyőidő-emlékeztető, éjszakai pihenőidő, autoplay és " +
                "személyre szabott ajánlás kapcsolható, költési limit állítható; " +
                "ezek tesztelés alatt állnak."
        ),
        KnowledgeEntry(
            id = "android-iphone-teszt",
            title = "Android teszt és iPhone állapota",
            keywords = listOf(
                "android", "iphone", "ios", "teszt", "tesztelo", "letoltes app",
                "play store", "app store", "mikor jon iphone", "samsung"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE tesztelése jelenleg Androidon zajlik. iPhone-ra még nem " +
                "érhető el, „hamarosan” érkezik; az iOS-előkészítés megtörtént, de " +
                "iOS build és TestFlight még nem indult. Nyilvános áruházi megjelenés " +
                "még nincs, a tesztelés zárt körben zajlik."
        ),
        KnowledgeEntry(
            id = "frissites",
            title = "Frissítés",
            keywords = listOf(
                "frissites", "update", "uj verzio", "nem frissul", "wifi frissites",
                "mobiladat", "letoltes frissites"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE frissítései automatikusan érkeznek az appba; új funkció " +
                "vagy javítás után érdemes újraindítani az appot. Ha korlátozott a " +
                "mobiladatod, otthon Wi-Fi-n frissíts. Ha egy funkció nem látszik, " +
                "lehet, hogy még tesztelés alatt áll vagy a frissítés még nem ért " +
                "el a telefonodra."
        ),
        KnowledgeEntry(
            id = "hibak-hibaelharitas",
            title = "Gyakori hibák és hibaelhárítás",
            keywords = listOf(
                "hiba", "nem mukodik", "szurke kepernyo", "lefagy", "nincs hang",
                "nincs kep", "live nem indul", "hibaelharitas", "ujrainditas",
                "internet", "gyenge net"
            ),
            status = "tesztelés alatt",
            content = "Gyakori hibák megoldása: ha a LIVE képe nem érkezik meg, ellenőrizd " +
                "az internetkapcsolatot és várd meg a jelzést; gyenge netnél az adás " +
                "szünetelhet. Ha az app lefagy vagy szürke képernyőt mutat, zárd be " +
                "és indítsd újra, és ellenőrizd, van-e frissítés. Ha nincs hang, " +
                "nézd meg a telefon és az app némítását. A VORQYNE tesztelés alatt " +
                "áll, ezért hibák előfordulhatnak; a pontos hibaüzenetet érdemes " +
                "megjegyezni és jelenteni."
        ),
        KnowledgeEntry(
            id = "beallitasok",
            title = "Beállítások és értesítések",
            keywords = listOf(
                "beallitasok", "ertesites", "notification", "nyelv beallitas",
                "biztonsagi beallitasok", "jollet", "kepernyoido", "koltesi limit",
                "autoplay"
            ),
            status = "tesztelés alatt",
            content = "A Beállításokban állítható a nyelv (32 nyelv), az értesítések " +
                "(kedvelés, hozzászólás, megosztás, kijelölt felhasználók LIVE-ja), " +
                "a biztonsági beállítások és a jóllét-védelem: képernyőidő, éjszakai " +
                "pihenőidő, autoplay, személyre szabott ajánlás és költési limit. " +
                "Ezek egy része még tesztelés alatt áll."
        ),
        KnowledgeEntry(
            id = "kovetes-kovetok",
            title = "Követés és követők",
            keywords = listOf(
                "kovetes", "kovetok", "kovetni", "unfollow", "kovetett",
                "feliratkozas", "kovetes gomb"
            ),
            status = "tesztelés alatt",
            content = "Más felhasználót a profilján vagy LIVE közben a Követés gombbal " +
                "követhetsz; akit követsz, annak videói a Követed feedben jelennek " +
                "meg, és értesítést kérhetsz a LIVE-jairól a Beállításokban."
        ),
        KnowledgeEntry(
            id = "owner-nagyakos",
            title = "Ki készíti a VORQYNE-t",
            keywords = listOf(
                "ki kesziti", "tulajdonos", "owner", "nagyakos", "fejleszto",
                "keszito", "csapat"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE-t Ákos és csapata fejleszti; Ákos felhasználóneve az " +
                "appban @nagyakos. A VORQYNE egyedi tervezésű, nem a TikTok másolata: " +
                "saját neon arculata, profilkép-keretei, szerencsekereke és " +
                "GEMSTORM játéka van."
        ),
        KnowledgeEntry(
            id = "ai-seged",
            title = "VORQI, a VORQYNE Segéd",
            keywords = listOf(
                "vorqi", "vorki", "ki vagy", "mi a neved", "hogy hivnak",
                "avatar neve", "ai seged", "mesterseges intelligencia",
                "chatbot", "segito", "kerdes valasz", "offline ai"
            ),
            status = "tesztelés alatt",
            content = "A VORQYNE Segéd neve VORQI (kiejtve: vorki). VORQI a " +
                "telefonon futó, offline AI, amely random és VORQYNE-val " +
                "kapcsolatos kérdésekre is válaszol, kérdéslimit és API-díj " +
                "nélkül. Amíg írsz neki, figyel; válaszadás közben gépel. " +
                "Friss információt (hírek, időjárás, árak) offline nem tud, " +
                "és tévedhet is; fontos ügyben ellenőrizd a választ."
        )
    )
}
