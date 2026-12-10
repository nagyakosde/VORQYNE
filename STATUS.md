# VORQYNE – fejlesztési állapot

Frissítve: 2026-12-10

## Ebben a fejlesztési körben
- Egységesebb prémium VORQYNE színrendszer és újrafelhasználható UI-elemek.
- Frissített gombok, üvegkártyák, címsorok és kategóriachipek.
- Animált, egyedileg színezett ajándékgrafikák a meglévő katalógushoz.
- A meglévő hat ajándék neve és COIN-ára változatlan:
  - AETHER – 120 COIN
  - PRISMA – 250 COIN
  - IGNIS – 900 COIN
  - VELOCITY – 1 800 COIN
  - NOCTIS – 5 000 COIN
  - NEXUS – 9 000 COIN
- Új Ajándék Effektek galéria és ajándékrészletező képernyő.
- LIVE-ajándékküldés után animált vizuális visszajelzés a küldő képernyőjén.
- A hiányzó LIVE/chat és fizetési adatbázis-migrációk alkalmazva a Supabase-projektre.

## Ellenőrzött adatbázis-állapot
- A Supabase projekt aktív.
- A live_sessions, live_chat_messages, live_likes és payment_transactions táblák létrejöttek.
- A live_chat_messages és live_sessions táblák bekerültek a supabase_realtime publikációba.
- A hat VORQYNE-ajándék aktív a katalógusban; a korábbi helyőrző ajándékok inaktívak.

## Még ellenőrizendő / nincs kész
- A teljes TypeScript-ellenőrzés és Node-tesztek a Codespaces aktuális munkapéldányán.
- A friss UI fizikai Android-eszközös ellenőrzése.
- A LIVE-ajándék animáció minden nézőhöz történő valós idejű továbbítása.
- A natív hangkeverő és az egyedi ajándékhangok. A jelenlegi giftAudio.ts csak prioritási/ducking szabályokat ír le; valódi hangkeverő nincs bekötve.
- A LIVE stream, chat, gift és COIN-folyamatok teljes végponttól végpontig tesztje.
- A fizetési szolgáltató és a szerveroldali fizetési visszaigazolás; jelenleg nincs valódi COIN-vásárlás.
- A Supabase Security Advisor által jelzett SECURITY DEFINER jogosultságok és a live_top_ranking nézet biztonsági felülvizsgálata.
