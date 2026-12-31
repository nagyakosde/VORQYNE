-- VORQYNE: videóbejelentések a VORQI shadow (háttér-moderációs) sorba.
-- Ákos kérése (2026-12-31): a videó alatti Bejelentés egy rendes, az adott
-- videóra vonatkozó jelentési folyamat legyen; a jelentés
--   1) az OWNER Bejelentések felületére érkezzen (ez a public.complaints
--      táblán át már ma is működik, ehhez NEM kell ez a migráció), és
--   2) a háttérben futó VORQI AI shadow sorába is bekerüljön
--      (public.vorqi_shadow_cases), CSAK javaslatként, szankció nélkül.
--
-- A vorqi_shadow_cases táblán jelenleg csak OWNER-olvasás él
-- (202612300001: grant select + vorqi_shadow_cases_owner_read policy),
-- ezért a kliens ma nem tud shadow-esetet beszúrni. Ez a migráció
-- ADDITÍVAN ad egy szűk beszúrási jogot:
--   - új reporter_id oszlop (a jelentő saját maga kell legyen),
--   - INSERT policy csak action_taken='none' mellett (szankció szerkezetileg
--     továbbra is lehetetlen), severity 0-100 között,
--   - a meglévő OWNER-olvasás változatlan.
--
-- ELŐKÉSZÍTETT migráció: éles futtatás csak Ákos külön jóváhagyásával.
-- Amíg nem fut le, az app a complaints-beszúrással az OWNER-felületre
-- akkor is eljuttatja a jelentést; a shadow-beszúrás best-effort, csendben
-- elmarad.

alter table public.vorqi_shadow_cases
  add column if not exists reporter_id uuid references public.profiles(id) on delete set null;

grant insert on public.vorqi_shadow_cases to authenticated;

drop policy if exists vorqi_shadow_cases_report_insert on public.vorqi_shadow_cases;
create policy vorqi_shadow_cases_report_insert on public.vorqi_shadow_cases
  for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and action_taken = 'none'
    and severity between 0 and 100
  );
