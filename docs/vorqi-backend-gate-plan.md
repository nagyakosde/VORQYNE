# VORQI szerveroldali vezérlőkapu — terv (NEM aktivált)

Ákos döntése nélkül semmilyen tábla, függvény vagy secret nem élesedik.
Ez a terv a kliensoldali kapu (`lib/vorqiController.js` v2) szerveroldali
kikényszerítését írja le, a 2026-12-29-i külső biztonsági értékelés alapján.

## Miért kell
A kliensoldali kapu módosított bundle-ből / közvetlen API-hívással kikerülhető.
Éles műveletet (tiltás, kódélesítés, tudásbázisba emelés, OWNER-jog) ezért
kizárólag szerver engedhet, aláírt munkamenettel.

## Terv
1. **Hitelesítés**: Supabase Auth JWT; OWNER szerep csak szerveroldali
   `profiles.role = 'owner'` alapján, kliens állítása nem számít.
2. **Négy külön tábla RLS-sel**:
   - `vorqi_shared_kb` — csak jóváhagyott tudás; felhasználó csak olvashat.
   - `vorqi_owner_memory` — csak OWNER; felhasználói végpontnak nincs joga.
   - `vorqi_quarantine` — csak OWNER/szerver; nyers külső tartalom lejárattal.
   - `vorqi_proposals` — OWNER-only olvasás/írás, szerveroldali állapotgép:
     `pending -> approved/rejected`, visszafelé nincs átmenet.
3. **Kettős jóváhagyás rekordokkal, nem boolean flaggel**:
   `vorqi_approvals` (proposal_id, approver: owner/veyra, döntés, időbélyeg,
   teszt-bizonyíték hivatkozás). Élesítés csak ha Ákos + Veyra rekord és
   zöld teszt bizonyíték is megvan — ezt szerverfüggvény ellenőrzi.
4. **Append-only auditnapló**: `vorqi_audit_log`, csak INSERT jog,
   UPDATE/DELETE senkinek; minden jóváhagyás/elutasítás/élesítés bekerül
   időbélyeggel és felhasználói azonosítóval.
5. **Szerveroldali validátor**: a `validateVorqiOutput` és
   `canPromoteProposal` logikája Edge Functionben is fut; a síkot a szerver
   határozza meg a JWT-ből, nem a kérés törzse.
6. **fetch_web_quarantine szerveren**: DNS-feloldás után a tényleges IP
   ellenőrzése (privát/loopback/link-local tartomány tilos), átirányítás
   követése tilos vagy minden ugrás újraellenőrzött, méret- és időkorlát,
   csak https, csak 443-as port. Ez véd DNS-rebinding és SSRF ellen —
   kliensen ez nem megoldható, ezért addig a kliens `redirect: 'error'`
   policyval gyűjt, és csak javaslatot/karantént ad.
7. **Titokszűrés szerveren is**: normalizálás (URL/Unicode/Base64/Hex)
   a klienssel azonos szabályokkal, plusz secret-scanning a javaslatokon.

## Aktiválási sorrend (külön jóváhagyással)
1. Migráció-tervezet átnézése (RLS policykkal), élesítés nélkül.
2. Shadow mód: szerver csak naplóz, műveletet nem hajt végre.
3. Ákos jóváhagyása után élesítés, S23-ellenőrzéssel.

Állapot 2026-12-29: kliens v2 kész; backend shadow aktiválva (RLS + auditnapló bizonyítva), éles művelet blokkolva.

## Shadow aktiválás (Ákos jóváhagyta 2026-12-29 18:41 CET)
Migráció: `supabase/migrations/202612290002_vorqi_backend_shadow.sql`
- 4 külön tábla (shared_kb / owner_memory / quarantine / proposals)
  + vorqi_approvals + append-only vorqi_audit_log + vorqi_backend_state
  (shadow_mode=true), mindegyiken RLS, anon/authenticated írás megvonva.
- Írás csak OWNER-ellenőrző szerverfüggvényeken át; élesítés shadowban
  blokkolva és naplózva; kettős jóváhagyás rekordokkal (owner+veyra+teszt).
- Aktiválás: Supabase Dashboard → SQL Editor → migráció futtatása, majd
  bizonyító lekérdezések a fájl végén. Futtatásig backend NINCS aktiválva.
