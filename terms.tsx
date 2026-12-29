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

export default function Terms(){ const tr=useTr();
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}>
  <View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:18,borderBottomWidth:1,borderBottomColor:'#29213A'}}>
   <TouchableOpacity onPress={()=>router.back()} style={{flexDirection:'row',alignItems:'center',gap:8}}><Ionicons name="chevron-back" size={23} color={C.white}/><Text style={{color:C.white,fontWeight:'700'}}>Vissza</Text></TouchableOpacity>
  </View>
  <PullRefreshScrollView contentContainerStyle={{padding:22,paddingBottom:48}}>
   <Text style={title}>{tr("Felhasználási feltételek")}</Text>
   <Text style={{color:'#A8C7E3',fontSize:11,fontWeight:'700',marginBottom:14}}>{tr("VORQYNE · ELŐZETES TERVEZET · 2026. december 13.")}</Text>
   <View style={{padding:13,borderRadius:13,backgroundColor:'#17242F',borderWidth:1,borderColor:'#4375A0',marginBottom:10}}>
    <Text style={{color:'#E1ECF6',fontSize:12,lineHeight:19}}>Fontos: ez a dokumentum a fejlesztés alatt álló szolgáltatás előzetes tervezete. A VORQYNE nyilvános elindítása, fizetős funkciók vagy felhasználói regisztráció élesítése előtt a tényleges működéshez és a német/EU joghoz kell igazítani, majd jogi szakemberrel ellenőriztetni.</Text>
   </View>
   <Paragraph>Hatálybalépés: a végleges közzététel napja. A jelenlegi tervezet önmagában nem jelenti azt, hogy minden felsorolt funkció már működik.</Paragraph>
   <Section heading="1. A szolgáltató és a szolgáltatás">A VORQYNE szolgáltatás üzemeltetője a jelenlegi fejlesztési szakaszban magánszemélyként eljáró Nagy Ákos. Kapcsolattartás: vorqyne@gmail.com. Postai cím: Landrückenstraße 42, 36148 Kalbach, Hessen, Németország. A VORQYNE közösségi szolgáltatás, amely profilok, videók és fényképek megosztását, hozzászólásokat, üzenetküldést és – amennyiben elérhetővé válik – élő közvetítéseket tesz lehetővé.</Section>
   <Section heading="2. Elfogadás és a fiók">A fiók létrehozásával a felhasználó kijelenti, hogy elolvasta és elfogadta a végleges Felhasználási feltételeket, valamint megismerte az Adatvédelmi tájékoztatót. A regisztráció során valós, elérhető e-mail-címet kell megadni. A felhasználó felel a bejelentkezési adatai biztonságáért és a fiókjából végzett tevékenységekért. Más személy fiókja engedély nélkül nem használható.</Section>
   <Section heading="3. Felhasználói tartalmak és magatartás">A felhasználó felel az általa közzétett videókért, képekért, hanganyagokért, szövegekért, kommentekért és üzenetekért, valamint azért, hogy azok közzétételéhez megfelelő jogokkal rendelkezzen. Tilos különösen a jogellenes, fenyegető, zaklató, gyűlöletkeltő, megtévesztő vagy mások jogait sértő tartalom; a személyes adatok jogosulatlan közzététele; a spam, csalás, botok és a szolgáltatás biztonságát veszélyeztető tevékenység; továbbá a kiskorúak szexuális kizsákmányolásával vagy veszélyeztetésével kapcsolatos bármely tartalom.</Section>
   <Section heading="4. Tartalmak felhasználási engedélye">A felhasználó megtartja a saját tartalmaihoz fűződő jogait. A VORQYNE részére nem kizárólagos, díjmentes, a szolgáltatás működtetéséhez szükséges engedélyt ad a tartalom tárolására, technikai feldolgozására, megjelenítésére és továbbítására a kiválasztott közönség számára. Ez az engedély a tartalom eltávolításához vagy a fiók megszüntetéséhez szükséges technikai és jogi időn túl nem terjed ki önálló, a szolgáltatástól független kereskedelmi felhasználásra.</Section>
   <Section heading="5. Moderáció, bejelentések és fiókintézkedések">A VORQYNE a bejelentett vagy észlelt szabálysértő tartalmakat a jogszabályok és a közzétett moderációs eljárás szerint vizsgálhatja. Indokolt esetben tartalmat korlátozhat vagy eltávolíthat, illetve figyelmeztetést, ideiglenes korlátozást vagy fiókfelfüggesztést alkalmazhat. A felhasználó a döntéssel kapcsolatos panaszát a vorqyne@gmail.com címen nyújthatja be. A végleges szabályzatnak részletesen ismertetnie kell a bejelentési, indokolási és jogorvoslati folyamatot.</Section>
   <Section heading="6. COIN-ok, virtuális ajándékok és fizetések">A COIN-ok és virtuális ajándékok csak akkor használhatók, ha az adott funkciót a VORQYNE ténylegesen aktiválta és a vásárlás előtt külön, egyértelmű tájékoztatást ad. A virtuális elemek nem minősülnek automatikusan valódi pénznek, és készpénzre váltás, felhasználók közötti átruházás vagy visszatérítés csak akkor lehetséges, ha azt külön, jogszerű feltételek kifejezetten biztosítják. Fizetés aktiválása előtt külön vásárlási, ár- és visszatérítési feltételeket kell közzétenni; a kötelező fogyasztói jogokat ezek nem korlátozhatják.</Section>
   <Section heading="7. Szellemi tulajdon">A VORQYNE név, márkajelzés, felület, szoftver és a szolgáltató által készített elemek a jogosult szellemi tulajdonát képezik. Ezek engedély nélküli másolása, visszafejtése vagy jogosulatlan kereskedelmi felhasználása tilos, kivéve, ha azt kötelező jogszabály megengedi.</Section>
   <Section heading="8. Elérhetőség és felelősség">A szolgáltatás fejlesztés alatt állhat, ezért egyes funkciók változhatnak, szünetelhetnek vagy megszűnhetnek. A jelen feltételek nem zárják ki és nem korlátozzák a jogszabály alapján ki nem zárható felelősséget, különösen a szándékos vagy súlyosan gondatlan károkozásért, illetve az élet, testi épség vagy egészség sérelméért fennálló felelősséget.</Section>
   <Section heading="9. A fiók megszüntetése">A felhasználó a fiók törlését a szolgáltatás erre szolgáló funkciójával vagy a kapcsolattartási e-mail-címen kérheti. A szolgáltató jogsértés, biztonsági kockázat vagy a szolgáltatás megszűnése esetén a jogszabályoknak megfelelően korlátozhatja vagy megszüntetheti a hozzáférést. A törlés nem érinti azokat az adatokat, amelyeket jogszabály alapján továbbra is meg kell őrizni.</Section>
   <Section heading="10. Módosítások és irányadó jog">A feltételek módosításáról a felhasználók megfelelő tájékoztatást kapnak. A módosítások nem vonhatják el a fogyasztókat megillető kötelező jogokat. Az irányadó jog és az illetékesség meghatározásánál a kötelező német és európai uniós fogyasztóvédelmi szabályokat is figyelembe kell venni.</Section>
   <Section heading="11. Kapcsolat">Kérdés, panasz vagy jogsértő tartalom bejelentése: vorqyne@gmail.com. Postai cím: Nagy Ákos, Landrückenstraße 42, 36148 Kalbach, Németország.</Section>
   <Text style={{color:'#8E879D',fontSize:11,lineHeight:17,marginTop:22}}>A végleges közzététel előtt különösen a korhatárra, a moderációra, a digitális tartalmakra, a COIN-vásárlásra, a visszatérítésekre és a fogyasztói elállási jogra vonatkozó részeket a tényleges üzleti modellhez kell igazítani.</Text>
  </PullRefreshScrollView>
 </SafeAreaView>;
}
