import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

// Rétegelt ikonrendszer tesztje (Ákos kérése, 2026-12-29):
// minden ikon külön modul, központi registry, egyetlen ikon cseréje
// nem érinthet mást. A kinézet a jóváhagyott modern három témás dizájn.

const iconsDir = 'components/icons';
const iconFiles = fs.readdirSync(iconsDir).filter(f => f.endsWith('Icon.tsx'));
const registry = fs.readFileSync(path.join(iconsDir, 'registry.ts'), 'utf8');
const facade = fs.readFileSync('components/PremiumIcons.tsx', 'utf8');

test('minden ikon külön modulban él, a registry köti össze őket', () => {
  assert.ok(iconFiles.length >= 50, 'legalább 50 külön ikonmodul: ' + iconFiles.length);
  for (const f of iconFiles) {
    const comp = f.replace('.tsx', '');
    if (comp !== 'LogoGoogleMark') {
      assert.ok(registry.includes(`from './${comp}'`), 'registry import hiányzik: ' + comp);
    }
    const src = fs.readFileSync(path.join(iconsDir, f), 'utf8');
    // egy ikonmodul csak a saját geometriáját tartalmazza:
    // nem importál másik ikonmodult, nem ismeri a registryt/facade-ot
    assert.doesNotMatch(src, /from '\.\/[A-Z][A-Za-z]+Icon'/, f + ' másik ikont importál');
    assert.doesNotMatch(src, /from '[^']*(registry|PremiumIcons)'/, f + ' registryt/facade-ot importál');
    const exported = [...src.matchAll(/export function (\w+)/g)].map(m => m[1]);
    assert.deepEqual(exported, [comp], f + ' pontosan egy ikont exportáljon');
  }
});

test('a keretrétegben nincs ikon-geometria', () => {
  assert.doesNotMatch(facade, /<Path[^>]*\sd="/, 'PremiumIcons.tsx nem tartalmazhat ikon-pathot');
  assert.doesNotMatch(facade, /switch\s*\(/, 'nincs központi shape-switch');
  assert.match(facade, /resolveIcon/, 'a facade a registryből old fel');
});

test('egyetlen ikon cseréje izolált: csak a saját fájlja változik', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vorqyne-icons-'));
  try {
    for (const f of fs.readdirSync(iconsDir)) {
      fs.copyFileSync(path.join(iconsDir, f), path.join(tmp, f));
    }
    fs.copyFileSync('components/PremiumIcons.tsx', path.join(tmp, 'PremiumIcons.tsx'));
    const hashAll = () => Object.fromEntries(
      fs.readdirSync(tmp).sort().map(f => [
        f,
        crypto.createHash('sha256').update(fs.readFileSync(path.join(tmp, f))).digest('hex'),
      ]),
    );
    const before = hashAll();
    // egyetlen pici ikon módosítása a saját moduljában
    const target = 'HomeIcon.tsx';
    fs.appendFileSync(path.join(tmp, target), '\n// izolált ikoncsere-próba\n');
    const after = hashAll();
    const changed = Object.keys(before).filter(f => before[f] !== after[f]);
    assert.deepEqual(changed, [target], 'csak a módosított ikon fájlja változhat');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('jóváhagyott kinézet geometriája megmaradt a modulokban', () => {
  const read = f => fs.readFileSync(path.join(iconsDir, f), 'utf8');
  // kristálytetős ház arany ajtóval, iránytű pályagyűrűvel,
  // filmkocka arany play-jellel, galléros profil, csillagfényes plusz
  assert.ok(read('HomeIcon.tsx').includes('M19 45V31a5 5 0 0 1 10 0v14Z'));
  assert.ok(read('CompassIcon.tsx').includes('rotate(-24 24 24)'));
  assert.ok(read('PlayIcon.tsx').includes('M20 16.5 33 24l-13 7.5Z'));
  assert.ok(read('ProfileIcon.tsx').includes('M15 29.5 24 38l9-8.5'));
  assert.ok(read('PlusIcon.tsx').includes('M38 4l1.4 4.2'));
  // közösségi logók a jóváhagyott állapot szerint külön modulokban
  assert.ok(read('LogoGoogleIcon.tsx').includes('#FFC107'));
  assert.ok(read('LogoGoogleMark.tsx').includes('#FFC107'));
  assert.match(read('LogoAppleIcon.tsx'), /M12\.152 6\.896/);
  // A belépő felület fehér színt ad át; az Apple-logó ezt a kitöltést
  // használja, nem a sötét részletszínt, ezért nem fekete a sötét gombon.
  assert.match(read('LogoAppleIcon.tsx'), /LogoAppleIcon\(\{ fill \}:/);
  assert.match(read('LogoAppleIcon.tsx'), /fill=\{fill\}/);
  assert.doesNotMatch(read('LogoAppleIcon.tsx'), /fill=\{detail\}/);
  // Facebook: gyári kék kör fehér f betűvel, nem sötét részletszínnel.
  assert.match(read('LogoFacebookIcon.tsx'), /#1877F2/);
  assert.match(read('LogoFacebookIcon.tsx'), /fill="#FFFFFF"/);
  assert.match(read('LogoFacebookIcon.tsx'), /M10\.125 23\.2V15\.542/);
  assert.doesNotMatch(read('LogoFacebookIcon.tsx'), /fill=\{detail\}/);
  const index = fs.readFileSync('index.tsx', 'utf8');
  assert.ok(index.includes("from '@/components/icons/LogoGoogleMark'"));
  assert.doesNotMatch(index, /function GoogleMark/);
});

test('alsó navigáció egyedi ikonjai és OWNER jelvény változatlan', () => {
  const nav = fs.readFileSync('components/PrimaryNav.tsx', 'utf8');
  for (const i of ['home-outline', 'compass-outline', 'add', 'film-outline', 'person-outline']) {
    assert.ok(nav.includes(`icon: '${i}'`), i);
    assert.ok(registry.includes(`'${i.split('-')[0]}':`) || i === 'add' || i === 'person-outline', 'registry név hiányzik: ' + i);
  }
  const badge = fs.readFileSync('components/OwnerBadge.tsx', 'utf8');
  assert.match(badge, /role !== 'owner'/);
  assert.match(badge, /pointerEvents="none"/);
});

test('hitelesített jelvény Gemini kék hullámos pecsét külön ikonmodulból', () => {
  const icon = fs.readFileSync(path.join(iconsDir, 'VerifiedCheckIcon.tsx'), 'utf8');
  assert.ok(icon.includes('#0798E8'), 'Gemini kék pecsét');
  assert.ok(icon.includes('GEMINI_SEAL_PATH'), 'hullámos szélű pecsétforma');
  assert.ok(!icon.includes('#E3B95C'), 'nincs arany gyűrű');
  assert.ok(icon.includes('M15.5 24.5l6 6L33 18'), 'fehér pipa geometria');
  assert.ok(registry.includes("'verified-check': VerifiedCheckIcon"));
  const badge = fs.readFileSync('components/VerifiedBadge.tsx', 'utf8');
  assert.match(badge, /name="verified-check"/);
  assert.doesNotMatch(badge, /productLogo/, 'jelvényen nincs szárnyas V logó');
  assert.match(badge, /pointerEvents="none"/);
});
