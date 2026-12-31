// Webshop Súgó/Infó — rövid magyar összefoglaló a rendelés menetéről
// (2026-12-31). Nem jogi tanácsadás; a bolt végleges feltételei az
// indulás előtt kerülnek rögzítésre.
export const SHOP_HELP_SECTIONS = [
  {
    id: 'status',
    icon: 'information-circle-outline',
    title: 'Fontos: az eladás még nem aktív',
    body: 'A VORQYNE Webshop hamarosan indul. Éles rendelés és fizetés az indulástól lesz elérhető; addig is előre megnézheted, hogyan működik majd a rendelés, a szállítás és a visszaküldés.',
  },
  {
    id: 'production',
    icon: 'construct-outline',
    title: 'Gyártási idő',
    body: 'Minden termék rendelésre készül, nincs raktárkészlet. Az elkészítés általában 2–5 munkanap; egyes termékeknél (pl. cipő, kötött áru) hosszabb is lehet. Az elkészítési idő nem tartalmazza a szállítás idejét.',
  },
  {
    id: 'shipping-time',
    icon: 'time-outline',
    title: 'Szállítási idő Európába',
    body: 'A teljes kézbesítési idő = elkészítési idő + szállítási idő. Európán belül a standard szállítás az elkészítés után jellemzően 5–20 munkanap, expressz esetén 1–3 munkanap. Ezek becslések, nem garantált határidők; ünnepek, időjárás és futárterhelés módosíthatja őket. Az EU-s rendelések jellemzően az EU-n belül készülnek, és onnan indulnak útnak.',
  },
  {
    id: 'carriers',
    icon: 'car-outline',
    title: 'Futárszolgálatok és csomagkövetés',
    body: 'A csomagot kézbesítő futárszolgálat a terméktől és a célországtól függ, ezért előre nem ígérhető egyetlen futárszolgálat. Feladáskor a csomagkövetési szám és a futár neve elérhetővé válik, így a csomag útja követhető. Ha egy rendelés több csomagban indul, csomagonként külön követési szám jár.',
  },
  {
    id: 'shipping-cost',
    icon: 'pricetag-outline',
    title: 'Szállítási költség',
    body: 'A szállítási díj terméktől, darabszámtól és célországtól függ; több terméknél általában az első darab díja a legmagasabb, a további daraboké alacsonyabb. A végleges szállítási költséget mindig fizetés előtt, a rendelés összegzésében látod majd — rejtett díj nem kerülhet rá utólag.',
  },
  {
    id: 'customs-vat',
    icon: 'globe-outline',
    title: 'Vám és ÁFA',
    body: 'Ha a termék az EU-n belül készül és EU-s címre megy, vám nem merül fel. EU-s kézbesítésnél ÁFA minden esetben felmerül; a mértéke a célországtól függ. Ha egy termék kivételesen EU-n kívül készül, a vám/ÁFA kezelése az értékhatároktól függhet — ezt rendelés előtt jelezzük.',
  },
  {
    id: 'damaged',
    icon: 'shield-checkmark-outline',
    title: 'Sérült, hibás vagy rossz termék',
    body: 'Ha a termék sérülten, hibásan, rossz nyomattal vagy nem a rendelt változatban érkezik, a kézbesítéstől számított 30 napon belül jelezd nekünk a rendelési számmal és jól látható fotókkal a hibáról. Jóváhagyott esetben ingyenes újraküldés vagy visszatérítés jár. Ilyenkor a hibás terméket általában nem kell visszaküldeni — csak akkor küldd vissza, ha kifejezetten kérjük és címet adunk hozzá.',
  },
  {
    id: 'lost',
    icon: 'search-outline',
    title: 'Elveszett csomag',
    body: 'Ha a csomag a becsült kézbesítési dátum után több mint 3 munkanappal sem érkezik meg, jelezd nekünk. Elveszett csomagnál a bejelentést legkésőbb a becsült kézbesítési dátumtól számított 30 napon belül kell megtenni; jóváhagyás esetén újraküldés vagy visszatérítés jár. Ha a követés kézbesítettnek mutatja a csomagot, először a futárnál, a postaládánál és a szomszédoknál érdemes érdeklődni.',
  },
  {
    id: 'size-remorse',
    icon: 'resize-outline',
    title: 'Rossz méret és meggondolás',
    body: 'Mivel minden darab rendelésre készül, nem tudunk visszafogadni és cserélni olyan terméket, amelynél a vásárló rossz méretet vagy színt választott, vagy meggondolta magát. Ezért rendelés előtt mindig ellenőrizd a mérettáblázatot és a kiválasztott színt. Ha viszont a termék a rendeléshez képest rossz méretben vagy színben érkezik, az hibás teljesítésnek számít: 30 napon belül, fotóval jelezd, és ingyenes csere vagy visszatérítés jár. A bolt végleges elállási feltételeit az indulás előtt, a fogyasztói jogokkal összhangban rögzítjük.',
  },
  {
    id: 'wrong-address',
    icon: 'location-outline',
    title: 'Rossz cím, át nem vett csomag',
    body: 'Ha a cím hibás vagy hiányos, illetve a csomagot nem veszik át (pl. csomagautomatából vagy átvételi pontról), a futár visszaküldi a csomagot. A visszaút lassú lehet, akár 4–6 hét is. A visszaérkezett csomagot 30 napig őrizzük; ezen belül újraküldés kérhető, de rossz cím vagy át nem vétel esetén az újraküldés szállítási költségét a vásárló viseli. 30 nap után a csomag már nem küldhető újra. Ezért a címet rendeléskor kétszer is ellenőrizd.',
  },
  {
    id: 'returns-address',
    icon: 'return-down-back-outline',
    title: 'Visszaküldés csak egyeztetve',
    body: 'Terméket soha ne küldj vissza előzetes egyeztetés és megadott visszaküldési cím nélkül: az engedély nélkül visszaküldött csomagot nem tudjuk feldolgozni, és a visszaküldés költsége sem térül meg. Hibás terméknél a fotós bejelentés az első lépés, nem a postázás.',
  },
  {
    id: 'refund',
    icon: 'cash-outline',
    title: 'Visszatérítés és újraküldés',
    body: 'Jóváhagyott hiba, rossz termék vagy elveszett csomag esetén választható az ingyenes újraküldés vagy a visszatérítés. A visszatérítés módját és idejét a fizetési mód határozza meg; a pontos menetet a rendelés visszaigazolásában és a bolt végleges feltételeiben rögzítjük indulás előtt.',
  },
];
