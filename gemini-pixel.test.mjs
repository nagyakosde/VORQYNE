import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');

test('Gemini pixel: háttér nem aurora fotó, dokk referencia méret', () => {
  const bg = read('./components/AuroraBackdrop.tsx');
  assert.match(bg, /#070B19/); assert.doesNotMatch(bg, /notificationsBackdrop/);
  const nav = read('./components/PrimaryNav.tsx');
  assert.match(nav, /left: 16, right: 16/); assert.match(nav, /height: 64/);
  assert.match(nav, /width: 60, height: 60/); assert.match(nav, /home-outline/);
});

test('Gemini pixel: Felfedezés chips a LIVE kártya előtt, VORQI kártya', () => {
  const s = read('./explore.tsx');
  assert.ok(s.indexOf("label: 'Trend'") >= 0);
  assert.ok(s.indexOf('filters.map') < s.indexOf("<TouchableOpacity onPress={() => router.push('/live-grid'"));
  assert.match(s, /CREATE • CONNECT • INSPIRE/);
  assert.match(s, /Keress alkotókat, trendeket/);
});

test('Gemini pixel: Alkotás/Videók/Profil/Profil menü referencia elrendezés', () => {
  assert.match(read('./create.tsx'), /Élő adás indítása/);
  assert.match(read('./create.tsx'), /TARTALOM LÉTREHOZÁSA • VÁLASSZ FORMÁTUMOT/);
  const v = read('./videos.tsx');
  assert.match(v, /height: 108, borderRadius: 14/);
  assert.doesNotMatch(v, /alignSelf: 'center', top: 72/);
  assert.match(read('./profile.tsx'), /width: 148, height: 148/);
  assert.match(read('./profile-menu.tsx'), /COIN egyenleg/);
  assert.match(read('./profile-menu.tsx'), /isVorqi/);
});

test('Gemini pixel: VORQI chat fejléc, chipek, hangmintás pill, dokk', () => {
  const s = read('./vorqi.tsx');
  assert.match(s, /VORQI AI SEGÉD/); assert.match(s, /Hangminta:/);
  assert.match(s, /ScrollView horizontal/); assert.match(s, /<PrimaryNav \/>/);
  assert.match(read('./components/VideoActionRail.tsx'), /\+1/);
});

test('Gemini újraellenőrzés: dokk film ikon, feed zene/hashtag, rail kitöltött ikonok', () => {
  assert.match(read('./components/PrimaryNav.tsx'), /film-outline/);
  assert.match(read('./home.tsx'), /VORQYNE Original Sound/);
  assert.match(read('./home.tsx'), /#VORQYNE #közösség #AI/);
  const rail = read('./components/VideoActionRail.tsx');
  assert.match(rail, /name="heart"/); assert.match(rail, /♛ OWNER/);
});

test('Gemini újraellenőrzés: Felfedezés chipek, LIVE piros, játék tét nélkül', () => {
  const s = read('./explore.tsx');
  assert.match(s, /#FF7A1A/); assert.doesNotMatch(s, /12,4E néző/);
  assert.match(s, /Párbajozz VORQYNE COIN-ért, tét nélkül/);
  assert.doesNotMatch(s, /COIN tétben/);
});

test('Gemini újraellenőrzés: Profil elválasztó, menü ikonok, VORQI chipek emoji nélkül', () => {
  assert.match(read('./profile.tsx'), /borderLeftWidth/);
  assert.match(read('./profile-menu.tsx'), /icon: 'bed', label: 'Veyra fotel'/);
  const v = read('./vorqi.tsx');
  assert.match(v, /bulb-outline/); assert.doesNotMatch(v, /💡 Trend/);
});

test('Gemini menükép: fejléc elválasztó, identitáskártya, sorok, VORQI kapcsoló', () => {
  const s = read('./profile-menu.tsx');
  assert.match(s, /borderBottomWidth: 1/);
  assert.match(s, /width: 72, height: 72, borderRadius: 16/);
  assert.match(s, /minHeight: 80/);
  assert.match(s, /width: 58, height: 32, borderRadius: 16/);
  assert.match(s, /KIKAPCSOLVA · shadow mód, csak javaslat/);
});

test('Videóhiba-javítás: háttérfolt nincs, dokk plusz képernyőnként, kiválasztott finom', () => {
  const bg = read('./components/AuroraBackdrop.tsx');
  assert.doesNotMatch(bg, /#0A1B24/);
  assert.doesNotMatch(bg, /width: 280, height: 280/);
  assert.match(bg, /rgba\(34,211,238,0\.20\)/);
  const nav = read('./components/PrimaryNav.tsx');
  assert.match(nav, /export function BottomDock/);
  assert.match(nav, /TOKENS\.gradients\.neon/);
  assert.doesNotMatch(nav, /pathname === '\/explore' \|\| pathname === '\/vorqi'/);
  assert.match(nav, /rgba\(245,158,11,0\.14\)/);
  assert.doesNotMatch(nav, /rgba\(245,197,99,0\.28\)' : 'transparent'/);
});

test('Videóhiba-javítás: feed fejléc két sor, sáv dokk felett, valódi komment, nincs módosítás', () => {
  const home = read('./home.tsx');
  assert.match(home, /justifyContent:'center',gap:24/);
  assert.match(home, /contentFit="cover"/);
  assert.match(home, /bottom: 126, right: 96/);
  assert.match(home, /from\('comments'\)\.select\('\*', \{ count: 'exact', head: true \}\)/);
  const rail = read('./components/VideoActionRail.tsx');
  assert.match(rail, /bottom: 118/);
  assert.match(rail, /AvatarWithFrame size=\{48\}/);
  assert.match(rail, /commentCount/);
  assert.doesNotMatch(rail, /Videó módosítása/);
});

test('Videóhiba-javítás: Felfedezés kereső/szűrő rés, avatar, ikonok, VORQI nem takar', () => {
  const s = read('./explore.tsx');
  assert.doesNotMatch(s, /marginRight: 58/);
  assert.doesNotMatch(s, /right: -58/);
  assert.match(s, /Ionicons name="options-outline"/);
  assert.match(s, /Ionicons name=\{item\.icon/);
  assert.match(s, /currentProfile \? <AvatarWithFrame size=\{34\}/);
  assert.match(s, /numberOfLines=\{1\} adjustsFontSizeToFit minimumFontScale=\{0\.72\}[^>]*>CREATE/);
  assert.doesNotMatch(s, /12,4E néző/);
  assert.match(s, /flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8/);
  assert.match(s, /VorqiAvatarView state="listening" size=\{128\}/);
  assert.doesNotMatch(s, /maxWidth: 210/);
});

test('Videóhiba-javítás: Videók betöltés, avatar, őszinte metaadat', () => {
  const v = read('./videos.tsx');
  assert.match(v, /Videók betöltése…/);
  assert.match(v, /currentProfile \? <AvatarWithFrame size=\{34\}/);
  assert.match(v, /row\.view_count/);
  assert.match(v, /♥ \{formatCount\(item\.likes\)\}/);
  assert.doesNotMatch(v, /▶ \{item\.likes\}/);
});

test('Videóhiba-javítás: OWNER szintvillanás nincs, profil sorrend és gyűrű', () => {
  assert.match(read('./components/LevelBadge.tsx'), /if \(!role \|\| role === 'owner'\) return null/);
  assert.match(read('./components/XpBar.tsx'), /if \(!role \|\| role === 'owner'\) return null/);
  const p = read('./profile.tsx');
  assert.match(p, /useState<string \| null>\(cached\?\.role \?\? null\)/);
  assert.doesNotMatch(p, /setRole\('member'\)/);
  assert.match(p, /width: 148, height: 148/);
  assert.ok(p.indexOf("t('profileEdit')") < p.indexOf('<XpBar'));
  assert.match(p, /paddingBottom: scrollBottomPadding\(insets\.bottom\)/);
  assert.match(p, /displayBio/);
  // Profil fejléc a Kezdőlap mintájára: eredeti logó balra, mellette VORQYNE felirat
  assert.match(p, /flexDirection: 'row', alignItems: 'center', gap: 6 \}\}><BrandMark size=\{28\} \/><Wordmark compact \/>/);
  assert.match(read('./home.tsx'), /<BrandMark size=\{28\}\/><Wordmark compact\/>/);
});

test('Videóhiba-javítás: profilmenü teljes alcím, pill nem takar, dokk tér', () => {
  const s = read('./profile-menu.tsx');
  assert.match(s, /numberOfLines=\{2\}[^>]*>\{item\.detail\}/);
  assert.match(s, /alignSelf: 'flex-start', marginTop: 12/);
  assert.match(s, /paddingBottom: scrollBottomPadding\(insets\.bottom\)/);
  assert.match(read('./PremiumUI.tsx'), /paddingBottom:scrollBottomPadding\(insets\.bottom\)/);
  assert.match(read('./messages.tsx'), /paddingBottom: 140/);
});

test('Videóhiba-javítás: fotel és háttér mód Gemini paletta', () => {
  const s = read('./vorqi-owner.tsx');
  for (const old of ['#090F15', '#152635', '#063B2E', '#BB8C1F', '#2EE66B', '#38BDF8', '#1B3042', '#101D28', '#2A4E6D', '#2A5B85']) {
    assert.ok(!s.includes(old), old + ' régi szín maradt');
  }
  assert.match(s, /SanitizedMessageText/);
  assert.doesNotMatch(s, /backgroundColor:c\.from==='Ákos'\?'#F59E0B'/);
  assert.match(s, /height: 360, borderRadius: 16/);
});

test('Gemini JSON tokenek, UI kit, strukturált VORQI és OWNER háttér', () => {
  const tokens = read('lib/tokens.ts') + read('lib/vorqyneTokens.ts');
  for (const c of ['#070B19', '#9D4EDD', '#22D3EE', '#EC4899', '#F59E0B', '#EF4444', 'rgba(13, 19, 38, 0.72)']) assert.ok(tokens.includes(c), c);
  assert.match(tokens, /szárnyas V logó eredeti/);
  const premium = read('PremiumUI.tsx');
  assert.match(premium, /GeminiDecisionButtons/);
  assert.match(premium, /GeminiQuickChip/);
  assert.match(premium, /GeminiSwitch/);
  assert.match(premium, /BEKAPCSOLVA/);
  const vorqi = read('vorqi.tsx');
  assert.match(vorqi, /StructuredAssistantMessage/);
  assert.match(vorqi, /Trend ötletek/);
  assert.match(vorqi, /Moderáció/);
  assert.match(vorqi, /Statisztika/);
  assert.match(vorqi, /Webshop/);
  const owner = read('vorqi-owner.tsx');
  assert.match(owner, /Mai műveletek/);
  assert.match(owner, /Összes javaslat naplója \(Zöld ✓ \/ Piros ✕\)/);
  assert.match(owner, /PRIVÁT OWNER-VORQI CHAT/);
  assert.match(owner, /GeminiSwitch/);
  const avatar = read('components/VorqiAvatar.tsx');
  assert.match(avatar, /1600.*3.2s/);
  assert.match(avatar, /thinking/);
  const brand = read('Brand.tsx');
  assert.match(brand, /#FF2E93/);
  assert.match(brand, /#9D4EDD/);
  assert.match(brand, /#00E5FF/);
});

test('Gemini ProfileMenu: valódi VORQI kapcsolóállapot és ikon színek', () => {
  const menu = read('./profile-menu.tsx');
  assert.match(menu, /@vorqyne\/vorqi-shadow-config/);
  assert.match(menu, /vorqiBackgroundOn \? 'BEKAPCSOLVA/);
  assert.match(menu, /KIKAPCSOLVA · shadow mód, csak javaslat/);
  assert.match(menu, /color=\{item\.color\}/);
  assert.doesNotMatch(menu, /role !== 'owner' \? <Image/);
  assert.match(menu, /paddingBottom: scrollBottomPadding\(insets\.bottom\)/);
});
