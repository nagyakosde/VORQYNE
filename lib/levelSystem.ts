// VORQYNE szintrendszer LV1-100 (Ákos jóváhagyása 2026-12-29).
// Minden feltétel módosítható OWNER panelből; alapértékek itt élnek,
// felülírás AsyncStorage + (aktiválás után) Supabase level_settings.
export type LevelGroup={min:number;max:number;name:string;color:string};
export const LEVEL_GROUPS:LevelGroup[]=[
 {min:0,max:10,name:'Újonc',color:'#BFE0EE'},
 {min:11,max:25,name:'Felfedező',color:'#3ED6C5'},
 {min:26,max:45,name:'Alkotó',color:'#E3B95C'},
 {min:46,max:65,name:'Sztár',color:'#6EC1FF'},
 {min:66,max:85,name:'Legenda',color:'#9BE8C3'},
 {min:86,max:100,name:'VORQYNE Ikon',color:'#F2DCA8'},
];
export const xpForLevel=(lv:number)=>lv<=0?0:lv===1?50:Math.round(90*Math.pow(lv-1,1.65)/10)*10;
export const groupForLevel=(lv:number)=>LEVEL_GROUPS.find(g=>lv>=g.min&&lv<=g.max)||LEVEL_GROUPS[0];
export const levelForXp=(xp:number)=>{let lv=0;while(lv<100&&xp>=xpForLevel(lv+1))lv++;return lv;};
// Szintenkénti feltételek: minden metrika OWNER által állítható.
export type LevelRequirement={level:number;xp:number;uploads:number;shares:number;liveCount:number;liveMinutes:number;followers:number;likes:number;comments:number;giftsSentCount:number;giftsSentValue:number;giftsReceivedCount:number;giftsReceivedValue:number;giftActiveDays:number;giftStreakDays:number};
const r=(n:number)=>Math.round(n);
export function defaultRequirement(lv:number):LevelRequirement{
 const t=lv-1;
 return {level:lv,xp:xpForLevel(lv),uploads:r(t*1.2),shares:r(t*2),liveCount:lv<11?0:r((lv-10)*0.8),liveMinutes:lv<11?0:r((lv-10)*25),followers:r(Math.pow(t,1.6)),likes:r(Math.pow(t,1.9)*2),comments:r(t*3),giftsSentCount:r(t*1.5),giftsSentValue:r(Math.pow(t,1.8)*3),giftsReceivedCount:r(t*1.2),giftsReceivedValue:r(Math.pow(t,1.8)*3),giftActiveDays:r(t*0.7),giftStreakDays:Math.min(30,r(t*0.35))};
}
export const REQUIREMENT_LABELS:Record<string,string>={xp:'XP összesen',uploads:'Videó feltöltés (db)',shares:'Megosztás (db)',liveCount:'LIVE indítás (db)',liveMinutes:'LIVE idő (perc)',followers:'Követő (db)',likes:'Kapott kedvelés (db)',comments:'Komment (db)',giftsSentCount:'Küldött ajándék (db)',giftsSentValue:'Küldött ajándék értéke (COIN)',giftsReceivedCount:'Kapott ajándék (db)',giftsReceivedValue:'Kapott ajándék értéke (COIN)',giftActiveDays:'Ajándékozós napok száma (gyakoriság)',giftStreakDays:'Ajándék sorozatnap (gyakoriság)'};
export type Mission={id:string;period:'napi'|'heti';title:string;target:number;xp:number;metric:string};
export const DEFAULT_MISSIONS:Mission[]=[
 {id:'watch20',period:'napi',title:'Nézz végig 20 videót',target:20,xp:200,metric:'views'},
 {id:'gem3',period:'napi',title:'GEMSTORM: játssz 3 párbajt',target:3,xp:250,metric:'gemstorm'},
 {id:'comment5',period:'napi',title:'Írj 5 kommentet',target:5,xp:100,metric:'comments'},
 {id:'share3',period:'napi',title:'Ossz meg 3 videót',target:3,xp:90,metric:'shares'},
 {id:'gift-send3',period:'napi',title:'Küldj 3 ajándékot LIVE-ban',target:3,xp:150,metric:'giftsSentCount'},
 {id:'gift-recv3',period:'napi',title:'Kapj 3 ajándékot LIVE-ban',target:3,xp:150,metric:'giftsReceivedCount'},
 {id:'upload5',period:'heti',title:'Tölts fel 5 videót',target:5,xp:500,metric:'uploads'},
 {id:'share10',period:'heti',title:'Ossz meg 10 videót',target:10,xp:300,metric:'shares'},
 {id:'live1',period:'heti',title:'Indíts LIVE-ot (min. 10 perc)',target:1,xp:400,metric:'liveCount'},
 {id:'follow50',period:'heti',title:'Szerezz 50 követőt',target:50,xp:600,metric:'followers'},
 {id:'gift-week',period:'heti',title:'Ajándékozz 5 különböző napon',target:5,xp:400,metric:'giftActiveDays'},
];
export type LevelSettings={liveGateLevel:number;liveGateFollowers:number;liveGateAccountDays:number;dailyXpCap:number;xpMultiplier:number;requirements:Record<number,Partial<LevelRequirement>>;missions:Mission[]};
export const DEFAULT_SETTINGS:LevelSettings={liveGateLevel:11,liveGateFollowers:50,liveGateAccountDays:3,dailyXpCap:1500,xpMultiplier:1,requirements:{},missions:DEFAULT_MISSIONS};
export const requirementFor=(lv:number,s:LevelSettings):LevelRequirement=>({...defaultRequirement(lv),...(s.requirements[lv]||{})});
export const LEVEL_SETTINGS_KEY='@vorqyne/level-settings-v1';
// XP-sáv haladás (csak profilban): szinten belüli XP, százalék, hátralévő.
export function xpProgress(totalXp:number){
 const xp=Math.max(0,Math.floor(Number(totalXp)||0));
 const level=levelForXp(xp);
 if(level>=100) return {level:100,nextLevel:100,totalXp:xp,currentXp:xp-xpForLevel(100),neededXp:0,remainingXp:0,percent:100};
 const start=xpForLevel(level), end=xpForLevel(level+1), needed=Math.max(1,end-start), current=Math.min(needed,Math.max(0,xp-start));
 return {level,nextLevel:level+1,totalXp:xp,currentXp:current,neededXp:needed,remainingXp:Math.max(0,end-xp),percent:Math.round(current/needed*100)};
}
