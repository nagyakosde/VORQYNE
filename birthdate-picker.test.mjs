import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
test('születési dátum görgethető év hónap nap választóval, billentyűzet nélkül',()=>{
 const picker=fs.readFileSync('components/BirthdatePicker.tsx','utf8');
 assert.match(picker,/label="Év"/);assert.match(picker,/label="Hónap"/);assert.match(picker,/label="Nap"/);
 assert.match(picker,/daysInMonth/);assert.match(picker,/snapToInterval/);
 for(const f of ['register.tsx','settings.tsx']){const s=fs.readFileSync(f,'utf8');assert.match(s,/BirthdatePicker/);assert.doesNotMatch(s,/TextInput value=\{birthdate\}/);}
 const startup=fs.readFileSync('StartupScreen.tsx','utf8');assert.match(startup,/MIN_LOADING_MS=10000/);
});
