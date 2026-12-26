import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const home=readFileSync(new URL('./home.tsx',import.meta.url),'utf8');
const profile=readFileSync(new URL('./profile.tsx',import.meta.url),'utf8');
const messages=readFileSync(new URL('./private-messages.tsx',import.meta.url),'utf8');
const notifications=readFileSync(new URL('./notifications.tsx',import.meta.url),'utf8');
const create=readFileSync(new URL('./create.tsx',import.meta.url),'utf8');

test('feed felső sáv: nincs üzenetek ikon, keresés és 3 opció marad',()=>{
  assert.ok(!home.includes("accessibilityLabel=\"Üzenetek\""));
  assert.ok(home.includes("accessibilityLabel=\"Keresés\""));
  for(const t of ['Követed','Neked','Trending']) assert.ok(home.includes(t));
});
test('védett zóna: felső sávban koppintva nem indul/leáll a videó',()=>{
  // A felső sáv külön rögzített réteg a videó felett: üres része elnyeli a koppintást,
  // csak a Követed/Neked/Trending és a keresés gomb működik, a videó nem indul/leáll.
  assert.ok(home.includes('zIndex: 30'));
  assert.ok(!home.includes('onTouchEnd'));
});
test('profil: nincs csengő, LIVE indítás helyett Üzenetek, LIVE a + menüben',()=>{
  assert.ok(!profile.includes('notifications-outline'));
  assert.ok(!profile.includes('LIVE indítás'));
  assert.ok(profile.includes("router.push('/private-messages')"));
  assert.ok(create.includes('LIVE indítása'));
});
test('Üzenetek képernyő: Üzenetek/Értesítések fülek',()=>{
  assert.ok(messages.includes('NotificationsPanel'));
  assert.ok(messages.includes("'notifications','Értesítések'"));
});
test('Értesítések: szűrők és külön Beállítás opció kapcsolókkal',()=>{
  for(const f of ['Összes','Követés','Ajándék','Rendszer']) assert.ok(notifications.includes(f));
  assert.ok(notifications.includes('Beállítás'));
  assert.ok(notifications.includes('Értesítés beállításai'));
  assert.ok(notifications.includes('Miről kérsz értesítést?'));
  assert.ok(notifications.includes('showSettings'));
});
test('Értesítések fejléc: státuszsor alatt, dupla pipa magyar felirattal',()=>{
  assert.ok(notifications.includes('useSafeAreaInsets'));
  assert.ok(notifications.includes('paddingTop:embedded?12:insets.top+12'));
  assert.ok(notifications.includes('accessibilityLabel="Összes értesítés olvasottnak jelölése"'));
  assert.ok(notifications.includes('disabled={!unread||busy}'));
  assert.ok(notifications.includes('opacity:unread?1:.4'));
});
test('Értesítések prémium v4: teljes háttér, keretek nélkül, modern jelvények',()=>{
  assert.ok(notifications.includes('notificationsBackdrop'));
  assert.ok(notifications.includes('VORQYNE / COMMUNITY'));
  assert.ok(notifications.includes('Neked szól'));
  assert.ok(notifications.includes('TypeBadge'));
  for(const t of ['person','heart','gift','chatbubble-ellipses','sparkles']) assert.ok(notifications.includes("'"+t+"'")||notifications.includes('"'+t+'"')||notifications.includes(t));
  assert.ok(notifications.includes('avatar_url'));
  assert.ok(notifications.includes('Még nincs értesítés'));
  assert.ok(!notifications.includes('GlassCard'));
  assert.ok(!notifications.includes('borderWidth'));
  assert.ok(!notifications.includes('RefreshControl'));
  assert.ok(notifications.includes('PullRefreshScrollView'));
});
