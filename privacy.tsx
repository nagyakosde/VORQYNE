import {useTr} from '@/lib/i18n/translations';
import React from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { PullRefreshScrollView } from '@/components/PullRefresh';

const title={color:C.white,fontSize:25,fontWeight:'900' as const,marginBottom:8};
const section={color:C.white,fontSize:16,fontWeight:'800' as const,marginTop:20,marginBottom:7};
const body={color:'#C5C1D2',fontSize:13,lineHeight:21};
function Paragraph({children}:{children:React.ReactNode}){return <Text style={body}>{children}</Text>;}
function Section({heading,children}:{heading:string,children:React.ReactNode}){return <View><Text style={section}>{heading}</Text><Paragraph>{children}</Paragraph></View>;}

export default function Privacy(){ const tr=useTr();
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:18,borderBottomWidth:1,borderBottomColor:'#29213A'}}>
   <TouchableOpacity onPress={()=>router.back()} style={{flexDirection:'row',alignItems:'center',gap:8}}><Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'700'}}>Vissza</Text></TouchableOpacity>
  </View>
  <PullRefreshScrollView contentContainerStyle={{padding:22,paddingBottom:48}}>
   <Text style={title}>{tr("Adatvédelmi tájékoztató")}</Text>
   <Text style={{color:'#A8C7E3',fontSize:11,fontWeight:'700',marginBottom:14}}>{tr("VORQYNE · ELŐZETES TERVEZET · 2026. december 13.")}</Text>
   <View style={{padding:13,borderRadius:13,backgroundColor:'#17242F',borderWidth:1,borderColor:'#4375A0',marginBottom:10}}>
    <Text style={{color:'#E1ECF6',fontSize:12,lineHeight:19}}>Fontos: ez előzetes adatvédelmi tervezet. A tényleges adatkezelés, a Supabase-projekt régiója, az adattárolás, a naplózás, a videó/LIVE-szolgáltatók, a fizetési partnerek és az adattörlési idők ellenőrzése nélkül nem tekinthető végleges vagy teljes GDPR-tájékoztatónak.</Text>
   </View>
   <Section heading="1. Az adatkezelő">A VORQYNE jelenlegi üzemeltetője és adatkezelője: Nagy Ákos, magánszemély. Postai cím: Landrückenstraße 42, 36148 Kalbach, Hessen, Németország. Kapcsolat és adatvédelmi kérelmek: vorqyne@gmail.com. Adatvédelmi tisztviselő elérhetősége jelenleg nincs megadva; annak kijelölési kötelezettségét az adatkezelés tényleges körülményei alapján kell megvizsgálni.</Section>
   <Section heading="2. Milyen adatokat kezelhetünk?">A fiók létrehozásakor a megadott e-mail-címet, felhasználónevet és megjelenített nevet kezelhetjük. A hitelesítéshez kapcsolódó adatokat a hitelesítési szolgáltató kezeli; a VORQYNE nem fér hozzá a felhasználó jelszavának olvasható formájához. Közösségi bejelentkezés választásakor az adott szolgáltató által visszaadott azonosító és alapvető profiladatok is érkezhetnek. A profil, a feltöltött tartalmak, kommentek, üzenetek, LIVE-adatok, COIN-tranzakciók és moderációs adatok csak az adott funkció tényleges használatakor keletkeznek. A működés és biztonság érdekében technikai naplóadatok – például időpont, eszköz- és alkalmazásadat, IP-cím vagy hibajelentés – is keletkezhetnek; a pontos naplózást indulás előtt dokumentálni kell.</Section>
   <Section heading="3. Az adatkezelés céljai és jogalapjai">A fiók létrehozása és működtetése, bejelentkezés és a kért funkciók nyújtása a GDPR 6. cikk (1) bekezdés b) pontján alapulhat. A szolgáltatás védelme, csalások és visszaélések megelőzése, valamint a rendszerhibák kivizsgálása – megfelelő érdekmérlegelés mellett – a 6. cikk (1) bekezdés f) pontján alapulhat. Jogszabályi kötelezettségek teljesítése a 6. cikk (1) bekezdés c) pontja szerint történhet. Nem szükséges, opcionális adatkezelés – például bizonyos analitikai vagy marketingfunkciók – csak megfelelő tájékoztatás és, ahol szükséges, hozzájárulás alapján végezhető.</Section>
   <Section heading="4. Szolgáltatók és adattovábbítás">A jelenlegi alkalmazáskódban a hitelesítés és a háttér-adatbázis a Supabase szolgáltatáshoz kapcsolódik. Google-, Apple- vagy Facebook-bejelentkezés csak akkor érintett, ha a felhasználó az adott lehetőséget választja és az integráció éles konfigurációja ezt lehetővé teszi. A szolgáltatók adatfeldolgozói szerepét, alvállalkozóit, szerverrégióját, adattárolási helyét és az esetleges EGT-n kívüli adattovábbítás garanciáit az élesítés előtt ellenőrizni és pontosan feltüntetni kell. Fizetési, LIVE-, videótárolási, analitikai vagy hirdetési szolgáltató csak akkor kerülhet ide, ha ténylegesen integrálva van.</Section>
   <Section heading="5. Megőrzési idő">A fiókadatokat a fiók fennállása alatt, majd a törlési kérelem feldolgozásához és a jogszabályi kötelezettségek teljesítéséhez szükséges ideig kezeljük. Biztonsági naplók, panaszok, tranzakciós és moderációs adatok megőrzési idejét külön adatmegőrzési szabályzatban kell rögzíteni. A végleges közzététel előtt az egyes adatkategóriákhoz konkrét, indokolt megőrzési időt kell rendelni.</Section>
   <Section heading="6. Az érintettek jogai">A GDPR feltételei szerint kérhető hozzáférés a személyes adatokhoz, azok helyesbítése, törlése, az adatkezelés korlátozása, valamint az adathordozhatóság. Jogos érdeken alapuló adatkezelés ellen tiltakozni lehet. Hozzájáruláson alapuló adatkezelésnél a hozzájárulás bármikor visszavonható; ez nem érinti a visszavonás előtti adatkezelés jogszerűségét. Kérelmedet a vorqyne@gmail.com címre küldheted. A kérelmekre a GDPR szerinti határidőben válaszolunk; szükség esetén a személyazonosság igazolását kérhetjük.</Section>
   <Section heading="7. Panasz benyújtása">Ha úgy véled, hogy személyes adataid kezelése sérti a jogszabályokat, panaszt tehetsz az illetékes adatvédelmi felügyeleti hatóságnál. A hesseni lakóhely vagy letelepedés alapján illetékes hatóság a Hessischer Beauftragter für Datenschutz und Informationsfreiheit (HBDI). A panasz benyújtásának joga nem érinti az egyéb jogorvoslati lehetőségeket.</Section>
   <Section heading="8. Kiskorúak adatai">A szolgáltatás korhatárát és a kiskorúakra vonatkozó külön szabályokat a nyilvános indulás előtt egyértelműen meg kell határozni. A VORQYNE nem kér szándékosan olyan személyes adatot, amely az adott korhatár mellett jogszerűen nem kezelhető. A korhatár, a szülői hozzájárulás és a gyermekvédelmi eljárások részleteit a végleges szabályzatban kell rögzíteni.</Section>
   <Section heading="9. Adatbiztonság">A szolgáltató megfelelő technikai és szervezési intézkedéseket alkalmaz az adatok védelmére. A tényleges intézkedések – többek között hozzáférés-kezelés, titkosítás, biztonsági mentések, naplózás, incidenskezelés és adatfeldolgozói szerződések – pontos leírását az éles rendszer állapotához kell igazítani. Internetes adattovábbítás teljes biztonsága nem garantálható.</Section>
   <Section heading="10. A tájékoztató módosítása">A tájékoztató módosulhat, ha a szolgáltatás vagy az adatkezelés változik. Lényeges változás esetén a felhasználókat megfelelő módon tájékoztatjuk. A mindenkor hatályos változat az alkalmazásban lesz elérhető.</Section>
   <Section heading="11. Kapcsolat">Adatvédelmi kérdések és kérelmek: vorqyne@gmail.com. Postai cím: Nagy Ákos, Landrückenstraße 42, 36148 Kalbach, Németország.</Section>
   <Text style={{color:'#8E879D',fontSize:11,lineHeight:17,marginTop:22}}>Ez a tervezet nem állítja, hogy az összes tervezett VORQYNE-funkció már működik. A véglegesítéshez fel kell mérni az éles adatfolyamokat, az összes adatfeldolgozót, a szerverrégiókat, a megőrzési időket és a korhatárra vonatkozó szabályokat.</Text>
  </PullRefreshScrollView>
 </SafeAreaView>;
}
