import React from 'react';
import { SafeAreaView,View,Text,TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { Screen,GlassCard,StatusLine,SectionTitle } from '@/components/PremiumUI';
import { BrandMark } from '@/components/Brand';
import { PrimaryNav } from '@/components/PrimaryNav';

const destinations = [
 {title:'Felfedezés',detail:'Új alkotók és témák',icon:'compass-outline',route:'/explore',accent:'#52DDF3'},
 {title:'Tartalom létrehozása',detail:'Videó, fotó és LIVE',icon:'add-circle-outline',route:'/create',accent:'#3879B2'},
 {title:'Alkotói profil',detail:'Saját tartalmaid és eszközeid',icon:'person-circle-outline',route:'/profile',accent:'#A3C5E2'},
 {title:'Beállítások',detail:'Fiók és adatvédelem',icon:'settings-outline',route:'/settings',accent:'#52DDF3'},
];

const guidance:Record<string,{eyebrow:string,description:string,next:string,icon:string}> = {
 'Üzenetek':{eyebrow:'PRIVATE CONNECTIONS',description:'A privát beszélgetések és az üzenetkérelmek biztonságos, külön felületen kapnak helyet.',next:'A beszélgetéslista és az üzenetküldés a privát üzenetek adatbázis-sémájának elkészülte után kapcsolható be.',icon:'chatbubbles-outline'},
 'Beszélgetés képernyő':{eyebrow:'DIRECT MESSAGES',description:'Személyes beszélgetések, médiaelőnézetek és olvasottsági állapotok.',next:'A valós üzenetküldés backend-táblákat, RLS-szabályokat és realtime eseményeket igényel.',icon:'chatbubble-ellipses-outline'},
 'Értesítési központ':{eyebrow:'ACTIVITY CENTER',description:'Követések, ajándékok, LIVE-események és rendszerüzenetek egy helyen.',next:'A valós értesítések külön értesítési adatfolyamból érkeznek; itt nem jelenítünk meg kitalált eseményeket.',icon:'notifications-outline'},
 'Hang oldal':{eyebrow:'SOUND LIBRARY',description:'Eredeti hangok és zenék felfedezése, mentése és hozzárendelése a tartalmaidhoz.',next:'A hangkatalógus és a licencelt zenei tartalom bekötése még szükséges.',icon:'musical-notes-outline'},
 'Hang- és ajándékbeállítások':{eyebrow:'LIVE AUDIO',description:'A LIVE hangélmény, a némítás és az ajándékhangok viselkedésének kezelése.',next:'A natív hangkeverő és a valódi ducking külön natív fejlesztést igényel.',icon:'volume-high-outline'},
 'Videó részletei':{eyebrow:'VIDEO DETAILS',description:'Tartalomadatok, alkotói információk és a közösségi interakciók helye.',next:'A teljes videórészletező és ajánlórendszer további backend-fejlesztést igényel.',icon:'play-circle-outline'},
 'Hashtag oldal':{eyebrow:'TOPIC DISCOVERY',description:'Témák és címkék köré szervezett videók és alkotók.',next:'A hashtag-feed és trendrangsor adatforrásának bekötése még szükséges.',icon:'pricetag-outline'},
 'LIVE felfedezés':{eyebrow:'LIVE DISCOVERY',description:'Élő közvetítések böngészése és a közösség aktuális adásainak megtalálása.',next:'Az élő adások listája a LIVE szolgáltatás valós idejű adatain alapul majd.',icon:'radio-outline'},
 'LIVE vendégek':{eyebrow:'LIVE GUESTS',description:'Vendégek meghívása, csatlakoztatása és a közös közvetítés kezelése.',next:'A több résztvevős publikálás és a meghívási jogosultságok még fejlesztendők.',icon:'people-outline'},
 'LIVE moderáció':{eyebrow:'LIVE SAFETY',description:'Chatfelügyelet, moderátori eszközök és biztonsági műveletek.',next:'A moderátori szerepköröket szerveroldali jogosultság-ellenőrzéssel kell védeni.',icon:'shield-checkmark-outline'},
 'Moderáció':{eyebrow:'TRUST & SAFETY',description:'Jelentések, tiltások és a közösség biztonságát szolgáló eszközök.',next:'A jelentések és moderációs műveletek csak szerveroldali jogosultság-ellenőrzés után aktiválhatók.',icon:'shield-outline'},
 'Statisztikák':{eyebrow:'CREATOR ANALYTICS',description:'A tartalmaid és LIVE-adásaid teljesítményének áttekintése.',next:'Csak ténylegesen mért backend-adatok jelenhetnek meg; becsült demóértékeket nem használunk.',icon:'analytics-outline'},
 'Adatvédelem és biztonság':{eyebrow:'PRIVACY & SECURITY',description:'Fiókvédelem, láthatóság és a személyes adataid feletti kontroll.',next:'A részletes adatvédelmi vezérlők és a szerveroldali hozzáférés-szabályozás még bővítendő.',icon:'lock-closed-outline'},
 'Nyelvválasztás':{eyebrow:'LANGUAGE',description:'A VORQYNE felületének nyelve és lokalizációs beállításai.',next:'A teljes alkalmazásszintű magyar és német fordítási rendszer bekötése még hátravan.',icon:'globe-outline'},
 'Követési kérelem':{eyebrow:'FOLLOW REQUESTS',description:'A privát profilodhoz érkező követési kérelmek kezelése.',next:'A kéréslista, elfogadás és elutasítás valós adatbázis-műveletei még bekötendők.',icon:'person-add-outline'},
 'Követők listája':{eyebrow:'YOUR COMMUNITY',description:'Azok az alkotók, akik követik a profilodat.',next:'A követők listája és a keresés külön lekérdezési képernyőként fejlesztendő.',icon:'people-outline'},
 'Követések listája':{eyebrow:'FOLLOWING',description:'Az általad követett alkotók és profilok áttekintése.',next:'A követési lista valós adatbázis-lekérdezését és lapozását még hozzá kell kötni.',icon:'person-add-outline'},
 'Kifizetési képernyők':{eyebrow:'CREATOR PAYOUTS',description:'Az alkotói bevétel és a kifizetési folyamat áttekintése.',next:'A kifizetéshez országfüggő személyazonosítás, adózási ellenőrzés és fizetési szolgáltató szükséges.',icon:'cash-outline'},
 'Tranzakciós előzmények':{eyebrow:'COIN LEDGER',description:'A COIN-jóváírások, ajándékküldések és visszatérítések naplója.',next:'A teljes tranzakciós képernyő csak a szerveroldali könyvelési eseményekkel együtt tekinthető késznek.',icon:'receipt-outline'},
 'VORQYNE Premium':{eyebrow:'PREMIUM MEMBERSHIP',description:'Exkluzív funkciók és extra alkotói lehetőségek áttekintése.',next:'Előfizetési csomag, ár, megújulás és lemondás csak a fizetési szolgáltató bekötése után aktiválható.',icon:'diamond-outline'},
 'Prémium előfizetés':{eyebrow:'PREMIUM MEMBERSHIP',description:'A tagsági előnyök és az előfizetés feltételeinek helye.',next:'Valós előfizetést nem indítunk, amíg az árazás, számlázás és platformos vásárlás nincs bekötve.',icon:'diamond-outline'},
 'Komment válaszok':{eyebrow:'COMMUNITY THREADS',description:'Válaszok és beszélgetési szálak egy adott hozzászólás körül.',next:'A válaszok külön szálas megjelenítése és értesítése még fejlesztendő.',icon:'return-down-forward-outline'},
};

export function FeaturePage({title,subtitle='VORQYNE prémium funkció',icon='sparkles'}:{title:string,subtitle?:string,icon?:any}) {
 const info=guidance[title]||{eyebrow:'VORQYNE EXPERIENCE',description:subtitle,next:'Ez a felület vizuálisan előkészített. A hozzá tartozó háttérfunkciókat külön fejlesztjük és ellenőrizzük.',icon};
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <Screen>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:8,marginBottom:20}}>
    <TouchableOpacity onPress={()=>router.canGoBack()?router.back():router.replace('/home')} accessibilityRole="button" style={{width:43,height:43,borderRadius:15,backgroundColor:C.panel2,borderWidth:1,borderColor:'#476580',alignItems:'center',justifyContent:'center'}}><Ionicons name="chevron-back" size={23} color={C.white}/></TouchableOpacity>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}><BrandMark size={27}/><Text style={{color:C.white,fontSize:12,fontWeight:'900',letterSpacing:2}}>VORQYNE</Text></View>
    <TouchableOpacity onPress={()=>router.push('/settings')} accessibilityRole="button" style={{width:43,height:43,borderRadius:15,backgroundColor:C.panel2,borderWidth:1,borderColor:'#476580',alignItems:'center',justifyContent:'center'}}><Ionicons name="settings-outline" size={20} color={C.muted}/></TouchableOpacity>
   </View>
   <LinearGradient colors={['#20415E','#192836','#101526']} start={{x:0,y:0}} end={{x:1,y:1}} style={{borderRadius:28,borderWidth:1,borderColor:'#3879B299',padding:22,marginBottom:20,overflow:'hidden'}}>
    <LinearGradient pointerEvents="none" colors={['#C5DAED20','#FFFFFF00']} style={{position:'absolute',top:0,left:0,right:0,height:150}}/>
    <View style={{width:76,height:76,borderRadius:25,backgroundColor:'#5F99CC33',borderWidth:1,borderColor:'#C5DAED99',alignItems:'center',justifyContent:'center',shadowColor:'#3879B2',shadowOpacity:.4,shadowRadius:18,elevation:5}}>
     <Ionicons name={info.icon as any} size={36} color="#C5DAED"/>
    </View>
    <Text style={{color:C.purple,fontSize:9,fontWeight:'900',letterSpacing:2.5,marginTop:19}}>{info.eyebrow}</Text>
    <Text style={{color:C.white,fontSize:28,fontWeight:'900',letterSpacing:-.8,marginTop:7}}>{title}</Text>
    <Text style={{color:'#C6D8E8',fontSize:13,marginTop:8,lineHeight:20}}>{info.description}</Text>
    <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:19,paddingTop:14,borderTopWidth:1,borderTopColor:'#FFFFFF20'}}>
     <View style={{width:7,height:7,borderRadius:4,backgroundColor:C.cyan}}/>
     <Text style={{color:C.cyan,fontSize:9,fontWeight:'900',letterSpacing:1.8}}>VORQYNE PREMIUM EXPERIENCE</Text>
    </View>
   </LinearGradient>
   <SectionTitle title="Gyors elérés"/>
   <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'}}>
    {destinations.map(item=><TouchableOpacity key={item.route} onPress={()=>router.push(item.route as any)} activeOpacity={.82} style={{width:'48.3%',minHeight:106,marginBottom:11,padding:13,borderRadius:19,backgroundColor:'#111628',borderWidth:1,borderColor:item.accent+'77'}}>
      <View style={{width:37,height:37,borderRadius:12,backgroundColor:item.accent+'22',alignItems:'center',justifyContent:'center'}}><Ionicons name={item.icon as any} size={20} color={item.accent}/></View>
      <Text style={{color:C.white,fontSize:12,fontWeight:'900',marginTop:10}}>{item.title}</Text>
      <Text style={{color:C.muted,fontSize:10,lineHeight:14,marginTop:3}}>{item.detail}</Text>
    </TouchableOpacity>)}
   </View>
   <StatusLine label="Fejlesztési állapot" detail={info.next} icon="information-circle-outline" tone="warning"/>
  </Screen>
  <PrimaryNav/>
 </SafeAreaView>;
}
