import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const register = readFileSync(new URL('./register.tsx', import.meta.url), 'utf8');
const migration = readFileSync(new URL('./supabase/migrations/202612180005_private_real_name.sql', import.meta.url), 'utf8');

test('regisztráció kér valódi nevet rövid privát megjegyzéssel', () => {
  assert.match(register, /Valódi név/);
  assert.match(register, /Nem jelenik meg másoknak az appban\./);
  assert.match(register, /validateRealName/);
});

test('valódi név privát metadata, nem megjelenő név', () => {
  assert.match(register, /real_name_private:cleanRealName/);
  assert.doesNotMatch(register, /full_name:cleanRealName/);
  assert.doesNotMatch(register, /display_name:cleanRealName/);
});

test('privát tábla RLS-sel, nem a nyilvános profiles táblában', () => {
  assert.match(migration, /create table if not exists public\.profile_private/);
  assert.match(migration, /enable row level security/);
  assert.doesNotMatch(migration, /alter table public\.profiles add column[^;]*real_name/);
});

// A validátor logikájának tükre (a TS forrás regexei alapján)
function validate(value) {
  const name = value.trim().replace(/\s+/g, ' ');
  if (name.length < 5 || name.length > 80) return null;
  const parts = name.split(' ');
  if (parts.length < 2 || parts.length > 5) return null;
  for (const part of parts) {
    if (!/^[\p{L}][\p{L}'’.-]*$/u.test(part)) return null;
    const letters = part.replace(/[^\p{L}]/gu, '');
    if (letters.length < 2) return null;
    if (/^(.)\1+$/u.test(letters.toLocaleLowerCase('hu-HU'))) return null;
  }
  return name;
}

test('valódi név validálás', () => {
  assert.equal(validate('  Nagy   Ákos '), 'Nagy Ákos');
  assert.equal(validate('Kovács-Nagy Anna-Mária'), 'Kovács-Nagy Anna-Mária');
  assert.equal(validate('Ákos'), null);
  assert.equal(validate('sjsjjsjdj'), null);
  assert.equal(validate('aaaa bbbb'), null);
  assert.equal(validate('Nagy Ákos123'), null);
  assert.equal(validate(''), null);
});
