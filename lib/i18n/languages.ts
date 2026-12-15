export const EUROPEAN_LANGUAGES = [
 {code:'hu',name:'Magyar'},{code:'en',name:'English'},{code:'de',name:'Deutsch'},
 {code:'fr',name:'Français'},{code:'es',name:'Español'},{code:'it',name:'Italiano'},
 {code:'pt',name:'Português'},{code:'nl',name:'Nederlands'},{code:'pl',name:'Polski'},
 {code:'cs',name:'Čeština'},{code:'sk',name:'Slovenčina'},{code:'ro',name:'Română'},
 {code:'bg',name:'Български'},{code:'hr',name:'Hrvatski'},{code:'sr',name:'Српски'},
 {code:'sl',name:'Slovenščina'},{code:'uk',name:'Українська'},{code:'ru',name:'Русский'},
 {code:'el',name:'Ελληνικά'},{code:'sv',name:'Svenska'},{code:'da',name:'Dansk'},
 {code:'fi',name:'Suomi'},{code:'nb',name:'Norsk'},{code:'et',name:'Eesti'},
 {code:'lv',name:'Latviešu'},{code:'lt',name:'Lietuvių'},{code:'ga',name:'Gaeilge'},
 {code:'mt',name:'Malti'},{code:'sq',name:'Shqip'},{code:'mk',name:'Македонски'},
 {code:'bs',name:'Bosanski'},{code:'is',name:'Íslenska'},
] as const;
export type LanguageCode = typeof EUROPEAN_LANGUAGES[number]['code'];
