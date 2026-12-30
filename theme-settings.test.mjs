import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');

function luminance(hex) {
  const c = hex.replace('#', '').slice(0, 6);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function palette(mode) {
  const src = read('theme.ts');
  const block = src.split(mode + ': {')[1].split('}')[0];
  const get = k => block.match(new RegExp(k + ": '(#[0-9A-Fa-f]{6})'"))[1];
  return { bg: get('bg'), text: get('white'), muted: get('muted') };
}

test('téma beállítás: világos fehér/fekete, sötét fekete/fehér, VORQYNE alapértelmezett, olvasható kontraszt', () => {
  const light = palette('light'), dark = palette('dark'), vorqyne = palette('vorqyne');
  assert.equal(light.bg, '#FFFFFF');
  assert.ok(luminance(light.text) < 0.05, 'világos módban fekete szöveg');
  assert.equal(dark.bg, '#070914');
  assert.ok(luminance(dark.text) > 0.9, 'sötét módban fehér szöveg');
  assert.ok(luminance(vorqyne.bg) < 0.05 && luminance(vorqyne.text) > 0.8);
  for (const p of [light, dark, vorqyne]) {
    const ratio = (Math.max(luminance(p.bg), luminance(p.text)) + 0.05) /
      (Math.min(luminance(p.bg), luminance(p.text)) + 0.05);
    assert.ok(ratio > 10, 'fő szöveg kontrasztja erős');
    const mutedRatio = (Math.max(luminance(p.bg), luminance(p.muted)) + 0.05) /
      (Math.min(luminance(p.bg), luminance(p.muted)) + 0.05);
    assert.ok(mutedRatio > 4.5, 'másodlagos szöveg is olvasható');
  }
});

test('téma beállítás: Beállításokban mindenki elérheti, választás perzisztens, egész appra hat', () => {
  const settings = read('settings.tsx');
  assert.match(settings, /TÉMA BEÁLLÍTÁS/);
  assert.match(settings, /Világos mód/);
  assert.match(settings, /Sötét mód/);
  assert.match(settings, /VORQYNE mód/);
  assert.match(settings, /Alapértelmezett Gemini neon világ/);
  assert.match(settings, /useAppTheme/);
  const provider = read('lib/appTheme.tsx');
  assert.match(provider, /THEME_STORAGE_KEY/);
  assert.match(provider, /AsyncStorage\.setItem\(THEME_STORAGE_KEY/);
  assert.match(provider, /AsyncStorage\.multiGet\(\[THEME_STORAGE_KEY/);
  assert.match(provider, /applyThemeMode/);
  const layout = read('_layout.tsx');
  assert.match(layout, /ThemeProvider/);
  assert.match(layout, /mode==='light'\?'dark':'light'/);
  // Shared surfaces follow the palette, not fixed dark colours.
  assert.match(read('PremiumUI.tsx'), /backgroundColor:C\.glass/);
  assert.match(read('components/PrimaryNav.tsx'), /colors=\{\[C\.nav2, C\.nav\]\}/);
  for (const f of ['profile.tsx', 'explore.tsx', 'notifications.tsx', 'shop.tsx', 'settings.tsx']) {
    assert.match(read(f), /useAppTheme\(\)/, f);
  }
});

test('téma beállítás: videófelületen a szöveg fehér marad minden témában', () => {
  for (const f of ['home.tsx', 'live-viewer.tsx', 'components/VideoActionRail.tsx']) {
    assert.match(read(f), /color: ?'white'|color="white"/, f);
  }
  assert.doesNotMatch(read('components/VideoActionRail.tsx'), /color: ?C\.white/);
});

test('téma minden fő felületen egyformán vált, videószöveg fehér marad', () => {
  const read = (f) => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
  // feed: videó feletti fülek/szerző fehér, üres állapot témázott
  assert.match(read('home.tsx'), /color:tab===item\?'white'/);
  assert.match(read('home.tsx'), /useAppTheme\(\)/);
  // profil fejléc és fülek témázott, videócím fehér a sötét átmeneten
  assert.match(read('profile.tsx'), /colors=\{\[C\.panel2,C\.bg2,C\.panel\]\}/);
  assert.match(read('profile.tsx'), /color:'white',fontWeight:'700',fontSize:10/);
  // üzenetek + értesítések: nincs fix sötét háttér, backdrop csak VORQYNE módban
  assert.match(read('private-messages.tsx'), /colors=\{\[C\.bg2,C\.bg\]\}/);
  assert.match(read('notifications.tsx'), /themeMode==='vorqyne'/);
  assert.match(read('notifications.tsx'), /getGlass/);
  // komment lap, LIVE, bolt, játék, VORQI panelek témázottak
  assert.match(read('comments.tsx'), /backgroundColor: C\.panel/);
  assert.match(read('live.tsx'), /backgroundColor: C\.panel2/);
  assert.match(read('live-studio.tsx'), /useAppTheme\(\)/);
  assert.match(read('games.tsx'), /useAppTheme\(\)/);
  assert.doesNotMatch(read('vorqi.tsx'), /rgba\(23,21,43/);
  assert.match(read('components/VorqyneDialog.tsx'), /colors=\{\[C\.panel2,C\.panel,C\.bg2\]\}/);
});

test('Gemini gombvilág: neon cián-magenta-lila, prémium arany, sötét kozmikus alapértelmezett', () => {
  const theme = read('theme.ts');
  assert.doesNotMatch(theme, /#FF55A8|#FF55B8|#D81B74|#E11D63/);
  assert.match(theme, /pink: '#FF2E93'/);
  assert.match(theme, /pink: '#C2187A'/);
  const icons = read('components/PremiumIcons.tsx');
  assert.doesNotMatch(icons, /#F02BAF|#FF7AD9/);
  const nav = read('components/PrimaryNav.tsx');
  assert.doesNotMatch(nav, /#E82DBB|#FF38C2/);
  assert.match(nav, /#F5C563/);
  const aurora = read('components/AuroraBackdrop.tsx');
  assert.match(aurora, /mode !== 'vorqyne'/);
  assert.match(aurora, /notificationsBackdrop/);
  for (const f of ['profile.tsx', 'profile-menu.tsx', 'settings.tsx']) {
    assert.match(read(f), /<AuroraBackdrop \/>/, f);
  }
});

test('Gemini gombdizájn: arany elsődleges, neon színátmenet', () => {
  const theme = read('theme.ts');
  assert.match(theme, /purple: \['#F5C563', '#E8B34B', '#C6932C'\]/);
  assert.match(theme, /pink: \['#00E5FF', '#9D4EDD', '#FF2E93'\]/);
  assert.doesNotMatch(theme, /#2E7CF6|#536DFF/);
  for (const f of ['profile.tsx','login.tsx','index.tsx','videos.tsx','explore.tsx','shop.tsx','vorqi.tsx','PremiumUI.tsx']) {
    assert.doesNotMatch(read(f), /#3879B2|#2563EB/, f);
  }
  // belépésnél nincs alsó menü/navigáció
  assert.doesNotMatch(read('login.tsx'), /PrimaryNav/);
  assert.doesNotMatch(read('index.tsx'), /PrimaryNav/);
  // valódi közösségi logók, nem földgömb-helyettesítő
  // rétegelt szerkezet: név a registryben, geometria külön modulban
  const registry = read('components/icons/registry.ts');
  assert.match(registry, /'logo-google': LogoGoogleIcon/);
  assert.match(registry, /'logo-apple': LogoAppleIcon/);
  assert.match(registry, /'logo-facebook': LogoFacebookIcon/);
  assert.match(read('components/icons/LogoGoogleIcon.tsx'), /#FFC107/);
  assert.doesNotMatch(registry, /'logo-(google|apple|facebook)': GlobeIcon/);
  // modern aranyozott OWNER jelvény képként
  assert.match(read('components/ownerBadgeImage.ts'), /modernebb arany koronás/);
  // alapértelmezett északi fény a közös képernyőn is
  assert.match(read('PremiumUI.tsx'), /<AuroraBackdrop \/>/);
});

test('világos mód: Alkotás sötét kártyáin a szöveg világos marad minden témában', () => {
  const create = read('create.tsx');
  assert.match(create, /useAppTheme\(\)/);
  // C.white világos módban fekete, a kártya viszont fix sötét (#111528):
  // kártyacím/alcím és LIVE cím fix világos szín, nem témázott.
  assert.match(create, /backgroundColor: '#111528'/);
  assert.match(create, /color: '#FAFCFE', fontWeight: '900', fontSize: 14/);
  assert.match(create, /color: '#B9C2DC', fontSize: 10/);
  assert.match(create, /color: '#FFFFFF', fontSize: 23/);
  assert.doesNotMatch(create, /color: ?C\.white, fontWeight: '900', fontSize: 14/);
  const ratio = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) /
    (Math.min(luminance(a), luminance(b)) + 0.05);
  assert.ok(ratio('#FAFCFE', '#111528') > 10, 'kártyacím kontrasztja erős');
  assert.ok(ratio('#B9C2DC', '#111528') > 7, 'kártya alcím kontrasztja erős');
});


test('Gemini rollout: régi mentett téma egyszer VORQYNE módra migrál, utána választás megmarad', () => {
  const theme = read('theme.ts');
  assert.match(theme, /THEME_DESIGN_VERSION = 'gemini-2026-12-30'/);
  assert.match(theme, /purple: '#7B2CBF'/);
  const provider = read('lib/appTheme.tsx');
  assert.match(provider, /multiGet\(\[THEME_STORAGE_KEY, THEME_DESIGN_VERSION_KEY\]\)/);
  assert.match(provider, /savedDesign !== THEME_DESIGN_VERSION/);
  assert.match(provider, /applyThemeMode\('vorqyne'\)/);
  assert.match(provider, /\[THEME_DESIGN_VERSION_KEY, THEME_DESIGN_VERSION\]/);
  assert.match(read('settings.tsx'), /Gemini dizájn aktív/);
});
