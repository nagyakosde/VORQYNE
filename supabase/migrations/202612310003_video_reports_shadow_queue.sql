-- VORQYNE: videóbejelentések a VORQI shadow (háttér-moderációs) sorba.
-- Ákos kérése (2026-12-31): a videó alatti Bejelentés egy rendes, az adott
-- videóra vonatkozó jelentési folyamat legyen; a jelentés
--   1) az OWNER Bejelentések felületére érkezzen (ez a public.complaints
--      táblán át már ma is működik, ehhez NEM kell ez a migráció), és
--   2) a háttérben futó VORQI AI shadow sorába is bekerüljön
--      (public.vorqi_shadow_cases), CSAK javaslatként, szankció nélkül.
--
-- JAVÍTOTT VÁLTOZAT (2026-12-31): az első változat éles futtatása 42703
-- hibával elakadt („column action_taken does not exist"), semmi nem futott
-- le belőle. Oka: az ÉLŐ vorqi_shadow_cases tábla NEM a repóban lévő
-- 202612300001-es definíció szerinti — élesben kézi átírással készült.
-- A 2026-12-30-i élő katalógus-export szerint a tábla VALÓS oszlopai:
--   id uuid primary key default gen_random_uuid(),
--   case_type text not null,
--   input jsonb not null default '{}',
--   expected jsonb,
--   actual jsonb,
--   passed boolean,
--   created_at timestamptz not null default now()
-- Nincs rajta content_type / content_id / author_id / category / severity /
-- suggestion / action_taken / strictness oszlop. Élő policy jelenleg csak
-- a vorqi_shadow_cases_admin_all (authenticated, ALL, vorqi_is_admin()),
-- ezért átlagos felhasználó ma nem tud shadow-esetet beszúrni.
--
-- A „csak javaslat, szankció nélkül" garancia a VALÓS sémával:
--   - a táblában egyáltalán nincs intézkedési/szankciós oszlop: egy beírt
--     sor önmagában semmit nem vált ki, feldolgozni csak az OWNER /
--     VORQI háttérfolyamat tudja (a meglévő admin policy változatlan);
--   - az új INSERT policy csak case_type='video_report' sort enged be,
--     és csak a jelentő saját nevében (reporter_id = auth.uid());
--   - a kiértékelési mezőknek (expected / actual / passed) üresnek (NULL)
--     kell lenniük: a jelentő nem rögzíthet eredményt vagy döntést;
--   - UPDATE / DELETE jogot ez a migráció nem ad senkinek.
-- A jelentés adatai (videó azonosító, szerző, kategória, súlyosság,
-- javaslat-szöveg) az input jsonb mezőbe kerülnek; a kliens
-- (video-report.tsx) már ebben a formában küld.
--
-- ELŐKÉSZÍTETT migráció: éles futtatás csak Ákos ÚJ, külön jóváhagyásával
-- (az első változatra adott jóváhagyás erre a javított tartalomra nem
-- vonatkozik). Amíg nem fut le, az app a complaints-beszúrással az
-- OWNER-felületre akkor is eljuttatja a jelentést; a shadow-beszúrás
-- best-effort, csendben elmarad. A migráció idempotens (if not exists /
-- drop policy if exists), részleges korábbi futás sem töri el.

alter table public.vorqi_shadow_cases
  add column if not exists reporter_id uuid references public.profiles(id) on delete set null;

create index if not exists vorqi_shadow_cases_reporter_idx
  on public.vorqi_shadow_cases (reporter_id, created_at desc);

grant insert on public.vorqi_shadow_cases to authenticated;

drop policy if exists vorqi_shadow_cases_report_insert on public.vorqi_shadow_cases;
create policy vorqi_shadow_cases_report_insert on public.vorqi_shadow_cases
  for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and case_type = 'video_report'
    and jsonb_typeof(input) = 'object'
    and expected is null
    and actual is null
    and passed is null
  );
