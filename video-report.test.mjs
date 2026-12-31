import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Ákos kérése (2026-12-31): a videó „Küldés ide:" lapján a Bejelentés
// opció az általános „Súgó és támogatás" oldalt nyitotta, aminek semmi
// köze az opcióhoz. Helyette rendes, az adott videóra vonatkozó jelentési
// folyamat kell: okválasztás, megjegyzés, küldés, visszaigazolás.
// A jelentés az OWNER Bejelentések felületére (complaints) érkezik, és
// best-effort bekerül a VORQI shadow sorába is (csak javaslat, szankció
// nélkül). Mellékhiba: a megosztó lap első opciója a bal szélen levágva
// látszott (a vízszintes lista elgörgetve nyílt).

test('a megosztó lap Bejelentés opciója a videó-jelentési folyamatot nyitja, nem a Súgót', () => {
  const home = read('./home.tsx');
  assert.match(home, /label:'Bejelentés'[^}]*pathname:'\/video-report'/);
  assert.match(home, /postId:post\?post\.id:'movie-'\+movieIndex/);
  assert.match(home, /authorId:post\?post\.user_id:/);
  assert.doesNotMatch(home, /label:'Bejelentés'[^}]*router\.push\('\/report'\)/);
});

test('a videó-jelentési képernyő létezik és route-ként elérhető', () => {
  assert.ok(existsSync(new URL('./video-report.tsx', import.meta.url)));
  assert.ok(existsSync(new URL('./app/video-report.tsx', import.meta.url)));
  const screen = read('./video-report.tsx');
  assert.match(screen, /Videó bejelentése/);
  assert.match(screen, /useLocalSearchParams/);
});

test('okválasztás: a kért kategóriák választhatók', () => {
  const screen = read('./video-report.tsx');
  for (const label of ['Spam', 'Erőszak', 'Gyűlöletbeszéd', 'Zaklatás', 'Szerzői jog', 'Egyéb']) {
    assert.match(screen, new RegExp(label), 'hiányzó ok: ' + label);
  }
  assert.match(screen, /VIDEO_REPORT_REASONS/);
  assert.match(screen, /setCategory\(r\.label\)/);
});

test('megjegyzés mező és küldés gomb, visszaigazolással', () => {
  const screen = read('./video-report.tsx');
  assert.match(screen, /Megjegyzés \(nem kötelező\)/);
  assert.match(screen, /maxLength=\{1000\}/);
  assert.match(screen, /Jelentés elküldése/);
  assert.match(screen, /Jelentés elküldve/);
  assert.match(screen, /Vissza a videóhoz/);
});

test('a jelentés az OWNER Bejelentések felületére megy (complaints, video típus, videó azonosító)', () => {
  const screen = read('./video-report.tsx');
  assert.match(screen, /from\('complaints'\)\.insert\(\{/);
  assert.match(screen, /content_type: 'video'/);
  assert.match(screen, /content_id: postId/);
  assert.match(screen, /reported_user_id: authorId \|\| null/);
  assert.match(screen, /reporter_id: auth\.user\.id/);
  assert.match(screen, /category,/);
});

test('a jelentés a VORQI shadow sorába is bekerül, csak javaslatként, szankció nélkül', () => {
  const screen = read('./video-report.tsx');
  assert.match(screen, /from\('vorqi_shadow_cases'\)\.insert\(\{/);
  // Az élő tábla valós sémája: case_type + input jsonb (nincs action_taken
  // oszlop); a „szankció nélkül" jelzés az input része, a kiértékelési
  // mezőket (expected/actual/passed) a kliens nem küldi.
  assert.match(screen, /case_type: 'video_report'/);
  assert.match(screen, /input: \{/);
  assert.match(screen, /action_taken: 'none'/);
  assert.match(screen, /severity: reason\?\.severity/);
  assert.match(screen, /suggestion:/);
  assert.doesNotMatch(screen, /passed:|expected:|actual:/);
});

test('a shadow-beszúrás adatbázis-oldalát előkészített, additív migráció adja (nem fut élesen)', () => {
  const migrationPath = './supabase/migrations/202612310003_video_reports_shadow_queue.sql';
  assert.ok(existsSync(new URL(migrationPath, import.meta.url)));
  const migration = read(migrationPath);
  assert.match(migration, /ELŐKÉSZÍTETT migráció/);
  assert.match(migration, /add column if not exists reporter_id/);
  assert.match(migration, /grant insert on public\.vorqi_shadow_cases to authenticated/);
  assert.match(migration, /vorqi_shadow_cases_report_insert/);
  // A valós élő sémához igazított feltételek: csak video_report eset,
  // kiértékelési mezők (expected/actual/passed) kötelezően üresek.
  assert.match(migration, /case_type = 'video_report'/);
  assert.match(migration, /expected is null/);
  assert.match(migration, /actual is null/);
  assert.match(migration, /passed is null/);
  assert.doesNotMatch(migration, /drop table|delete from|truncate/i);
});

test('megosztó lap: az első opció nem vágódik le (nincs gap a vízszintes listákon, nyitáskor x=0)', () => {
  const sheet = read('./components/ShareSheet.tsx');
  assert.doesNotMatch(sheet, /contentContainerStyle=\{\{gap:/);
  assert.match(sheet, /actionsScrollRef/);
  assert.match(sheet, /peopleScrollRef/);
  assert.match(sheet, /scrollTo\(\{x:0,y:0,animated:false\}\)/);
  assert.match(sheet, /marginRight:18/);
  assert.match(sheet, /marginRight:16/);
});
