# Veyra híd (Supabase) — tervezet, nem aktivált

Ákos kérdése 2026-12-28: backend-hidat nem tudjuk kiépíteni?
De igen, lépésekben:
1. Kliensoldal kész (lib/vorqiVeyraBridge.js): OWNER üzenet/jóváhagyás/állapot
   sorba állítása és szinkronkísérlet, őszinte hibával, ha tábla még nincs.
2. Migráció tervezet: 202612280003_veyra_bridge_DRAFT.sql, RLS csak OWNER.
   Aktiválás csak Ákos külön engedélyével.
3. Veyra oldali feldolgozó (szerveroldali kulcs, secret) külön jóváhagyás után:
   olvassa a pending üzeneteket/jóváhagyásokat, választ ír vissza.
   Secret kliensbe tilos. Kritikus kód/tiltás/pénz/jogi továbbra Ákos döntése.
