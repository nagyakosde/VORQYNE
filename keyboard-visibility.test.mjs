import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Ákos kérése (2026-12-31): ahol ír, az írómező és a küldés gomb
// látszódjon a billentyűzet felett, minden szövegbeviteli felületen.
// Ezek a tesztek a billentyűzet-kezelés szerkezeti mintáit rögzítik,
// hogy egy későbbi módosítás ne ronthassa el őket észrevétlenül.

test('közös KeyboardSafeView padding viselkedést használ', () => {
  const wrapper = read('./components/KeyboardSafeView.tsx');
  assert.match(wrapper, /behavior="padding"/);
  assert.match(wrapper, /export function useKeyboardHeight/);
});

test('kommentpanel a billentyűzet fölé ül, nem takarja a billentyűzet az írósort', () => {
  const comments = read('./comments.tsx');
  // A fix magasságú alsó panel a mért billentyűzet-magassággal mozdul fel,
  // és annyival alacsonyabb, hogy a fejléc is képernyőn maradjon.
  assert.match(comments, /useKeyboardHeight\(\)/);
  assert.match(comments, /marginBottom: keyboardHeight/);
  assert.match(comments, /sheetBaseHeight - keyboardHeight/);
  // A régi, csak az írósort burkoló, Androidon hatástalan KAV-minta megszűnt.
  assert.doesNotMatch(comments, /behavior=\{Platform\.OS === 'ios' \? 'padding' : 'height'\}/);
});

test('ranglista OWNER szint-szerkesztő mezői KeyboardSafeView védelem alatt állnak', () => {
  const leaderboard = read('./leaderboard.tsx');
  assert.match(leaderboard, /import \{ KeyboardSafeView \} from '@\/components\/KeyboardSafeView'/);
  assert.match(leaderboard, /<KeyboardSafeView>\s*<PullRefreshScrollView/);
  assert.match(leaderboard, /<\/PullRefreshScrollView>\s*<\/KeyboardSafeView>/);
});

test('naplózások kereső- és dátummezői KeyboardSafeView védelem alatt állnak', () => {
  const log = read('./moderation-log.tsx');
  assert.match(log, /import \{ KeyboardSafeView \} from '@\/components\/KeyboardSafeView'/);
  assert.match(log, /<KeyboardSafeView>\s*<PullRefreshScrollView/);
  assert.match(log, /<\/PullRefreshScrollView>\s*<\/KeyboardSafeView>/);
});

test('OWNER panel és Veyra fotel padding viselkedést használ Androidon is', () => {
  const owner = read('./vorqi-owner.tsx');
  assert.match(owner, /<KeyboardAvoidingView behavior="padding"/);
  assert.doesNotMatch(owner, /behavior=\{Platform\.OS === 'ios' \? 'padding' : 'height'\}/);
  assert.match(owner, /automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"/);
});

test('VORQI chat beviteli mezője nem ragadhat letiltva, a sáv koppintásra fókuszál', () => {
  // Ákos hibajelzése (2027-01-01): néha nem nyílt meg a billentyűzet a
  // VORQI chatben. Ok: a mező editable={!generating} mellett a generálás
  // alatt (és egy elmaradt állapotfrissítésnél végleg) nem volt
  // szerkeszthető. A zár megszűnt; a küldést továbbra is a canSend őrzi.
  const vorqi = read('./vorqi.tsx');
  assert.doesNotMatch(vorqi, /editable=\{!generating\}/);
  // A beviteli sáv koppintásra kifejezetten fókuszálja a mezőt, így a
  // billentyűzet a pill keretére eső koppintásnál is feljön.
  assert.match(vorqi, /const inputRef = useRef<React\.ElementRef<typeof TextInput>>\(null\);/);
  assert.match(vorqi, /<TextInput\s+ref=\{inputRef\}/);
  assert.match(vorqi, /onPress=\{\(\) => inputRef\.current\?\.focus\(\)\}/);
});

test('a már védett fő felületek megőrzik a közös burkolót', () => {
  // Bejelentkezés, üzenetek, VORQI chat, felfedezés, shop, beállítások:
  // ezek eddig is a KeyboardSafeView / Screen burkolót használták.
  for (const file of ['./login.tsx', './private-messages.tsx', './vorqi.tsx', './explore.tsx', './shop.tsx', './settings.tsx', './notifications.tsx', './videos.tsx']) {
    assert.match(read(file), /KeyboardSafeView/, file);
  }
  const premium = read('./PremiumUI.tsx');
  assert.match(premium, /<KeyboardSafeView><PullRefreshScrollView/);
});
