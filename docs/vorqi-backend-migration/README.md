# VORQI backend additív migráció — előkészítés

Állapot: **előkészítve, nem futtatva**. Éles futtatás csak Ákos külön
jóváhagyásával, böngészős Supabase SQL Editorban.

## Miért kell

- Élő ellenőrzés (2026-12-30, csak SELECT): public séma 52 tábla + 1 nézet,
  RLS mind az 52 táblán, 78 policy. A `vorqi_*` és `veyra_bridge_*` táblák
  az élő listában **nem szerepeltek**, miközben a kliens
  (`lib/vorqiVeyraBridge.js`) már használja a híd táblákat, és a repóban
  DRAFT/shadow migrációk vannak. Vagyis a korábbi „shadow aktív” bizonyítás
  objektumai élő public sémában nem találhatók — ez a migráció pótolja őket
  additív módon.
- Javított eltérés: a régi híd DRAFT `decided_by` ellenőrzése csak
  `akos`/`veyra_duty` értéket engedett, a kliens viszont `veyra` értékkel
  olvassa vissza a döntéseket; az új migráció mindhármat engedi.

## Tartalom

`supabase/migrations/202612300001_vorqi_backend_additive.sql` — 14 új tábla:

- `vorqi_backend_state` (shadow_mode alapból true), `vorqi_shared_kb`,
  `vorqi_owner_memory`, `vorqi_quarantine`, `vorqi_proposals`,
  `vorqi_approvals`, `vorqi_audit_log` (append-only triggerrel),
  `vorqi_shadow_config` (auto_sanction/auto_ban/auto_deploy szerkezetileg
  false), `vorqi_shadow_cases` (action_taken csak 'none'),
  `vorqi_change_proposals` (élesíthető állapot csak owner+veyra+teszt),
  `vorqi_idempotency_keys`,
  `veyra_bridge_messages`, `veyra_bridge_approvals`, `veyra_bridge_status`.
- RLS minden táblán; anon semmit nem kap; belső táblák OWNER-only olvasás
  (`profiles.role='owner'`), írás csak RPC/service role; közös tudás
  bejelentkezett felhasználónak olvasható; híd csak saját OWNER sorokra.
- RPC-k: `vorqi_submit_proposal`, `vorqi_decide_proposal`,
  `vorqi_promote_proposal` (shadow módban élesítés blokkolva + naplózva).
- Meglévő táblát/oszlopot/policy-t nem módosít, nem töröl; `if not exists`
  miatt újrafuttatása nem duplikál.

## Futtatási sorrend (jóváhagyás után)

1. `00_precheck.sql` — csak olvasás; ha létező vorqi/veyra objektumot mutat,
   diff kell, nem vak futtatás.
2. Migrációs SQL egyben, SQL Editorban. Várt: „Success. No rows returned.”
3. `02_verify.sql` — 14 tábla RLS-sel, shadow true, anon grant üres.
4. Második (nem-OWNER) fiókkal RLS próba: belső táblákból 0 sor / hiba,
   hídba írás tiltva; OWNER fiókkal híd üzenet küldése és visszaolvasása.
5. S23 ellenőrzés: Veyra fotel üzenet hídba megy, javaslat-döntés szinkronizál.

## Visszagörgetés

Csak külön jóváhagyással: a 14 új tábla és a `vorqi_*` függvények eldobása
(`drop table ... cascade` sorrendben). Adatvesztés a híd/javaslat sorokra
nézve ilyenkor valós, ezért alapból nem tesszük.

## Nyitott pontok

- Edge Function kapu (step-up auth, DNS-rebinding/egress szűrés) még nincs;
  ez a migráció DB-szintű kapu, nem helyettesíti.
- Szintrendszer DRAFT és egyéb DRAFT migrációk külön döntés tárgyai,
  ebben a fájlban nincsenek.
