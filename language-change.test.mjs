import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
const tr=fs.readFileSync(new URL('./lib/i18n/translations.ts',import.meta.url),'utf8');
test('all 32 languages have new keys',()=>{
  for(const k of ['profileEdit','startLive','createContent','recordVideo','uploadVideo','photoGallery','videoEditor','drafts','liveNow']){
    assert.equal((tr.match(new RegExp(k+":'",'g'))||[]).length,32,k);
  }
});
test('language change emits and caches',()=>{
  assert.match(tr,/setAppLanguage/);
  assert.match(tr,/DeviceEventEmitter\.emit\(LANGUAGE_CHANGED_EVENT/);
  assert.match(tr,/currentLang/);
});
test('main screens use translations',()=>{
  for(const f of ['language.tsx','settings.tsx','profile.tsx','explore.tsx','videos.tsx','create.tsx','login.tsx','register.tsx']){
    const s=fs.readFileSync(new URL('./'+f,import.meta.url),'utf8');
    assert.match(s,/useT\(\)/,f);
    assert.match(s,/t\('/,f);
  }
  const lang=fs.readFileSync(new URL('./language.tsx',import.meta.url),'utf8');
  assert.match(lang,/setAppLanguage\(code\)/);
  assert.doesNotMatch(lang,/>Nyelv</);
});
