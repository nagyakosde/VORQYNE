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

## Repó–élő migráció szinkron (2026-12-30)

Az élő Supabase-ben SQL Editorból alkalmazott és a
`supabase_migrations.schema_migrations` naplóban rögzített migrációk
repó-fájljai, élő verziónevekkel, idempotens tartalommal:

- `20261230182500_audit_append_only.sql` — audit append-only
  (a `202612300002` fájllal azonos konvergens tartalom).
- `20261230183300_audit_force_rls_owner.sql` — audit FORCE RLS +
  owner SELECT/INSERT policyk.
- `20261230183600_force_rls_15_owner_tables.sql` — 15 operatív
  vorqi/moderation tábla FORCE RLS + owner_all.
- `20261230184000_bridge_force_rls_owner.sql` — 3 veyra_bridge
  tábla FORCE RLS + owner_all.
- `20261230184800_vorqi_is_admin_owner.sql` — vorqi_is_admin()
  role in ('admin','owner').
- `20261230191500_bridge_drop_own_all.sql` — a gyengébb
  `*_own_all` policy (owner_id = auth.uid()) törlése a 3
  veyra_bridge tábláról; marad owner_all (postgres) és `*_owner`
  (owner_id = auth.uid() AND profiles.role = 'owner'), FORCE RLS
  változatlan. Élő verify: public policy 115 → 112, owner tesztben
  saját sorok láthatók, nem-owner tesztben 0 sor.

Így a 17 vorqi/veyra tábla (14 vorqi + 3 bridge) és a 3 moderation
tábla, összesen 20 tábla FORCE RLS-sel él, a public sémában
összesen 112 policyval. Friss környezetben a
`202612300001` önmagában továbbra sem hozza létre az összes élő
objektumot (pl. vorqi_shadow_audit, prevent_audit_change,
vorqi_is_admin eredete a kézi sémából való) — a fenti fájlok
hiányzó előfeltételnél szándékosan hibáznak (fail closed).
