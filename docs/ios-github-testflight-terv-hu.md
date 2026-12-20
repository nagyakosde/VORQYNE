# VORQYNE iPhone-tesztelés: GitHub és Apple terv

Készült: 2026-12-20. Állapot: **iOS konfiguráció és terv GitHubra feltöltve; iOS build/TestFlight nem történt.**

## Rövid válasz

Az APK Android-csomag, iPhone-ra nem telepíthető. GitHubon el lehet készíteni az iOS kódot és macOS runneren le is lehet fordítani. Valódi iPhone-ra adható, TestFlighton terjeszthető buildhez azonban Apple-oldali aláírás kell: fizetős Apple Developer Program tagság, tanúsítvány, provisioning profile és App Store Connect hozzáférés. Ezt GitHub nem tudja kiváltani, mert az iPhone csak Apple által elfogadott aláírással telepít alkalmazást a szokásos tesztelői úton.

## Jelenlegi állapot a repóban

- Expo SDK 58, React Native 0.88.2, verzió/runtime 0.3.0.
- Eredetileg `platforms: ["android"]`, ezért az app Androidra volt konfigurálva.
- iOS bundle identifier már szerepelt: `com.vorqyne.app`.
- Kamera- és mikrofonengedély-szöveg már volt; fotótár-szöveg hiányzott.
- Natív függőségek: LiveKit + WebRTC, Kai by k-ID, expo-image-picker, expo-video, expo-secure-store. Ezek miatt iOS-en is natív build kell, nem elég OTA.
- `expo-notifications` nincs telepítve; a jelenlegi Értesítések képernyő alkalmazáson belüli lista, nem APNs push. Pushhoz külön csomag, Apple Push tanúsítvány/kulcs és entitlement kell majd.
- Meglévő GitHub workflow csak Androidot ellenőriz és Android OTA-t publikál.

## GitHubra feltöltve

- `app.json`: iOS platform hozzáadva, bundle ID `com.vorqyne.app`, build number `1`, magyar kamera/mikrofon/fotótár engedélyszövegek, image-picker plugin engedélyszövegek.
- `eas.json`: `ios-simulator`, `ios-preview`, `ios-testflight` profil, production iOS rész és üres submit profil. Az `ascAppId` csak Apple-fiók után tölthető ki.
- `docs/ios-github-actions-draft.yml`: nem aktív workflow-vázlat macOS runnerre. Szándékosan nincs `.github/workflows` alatt. Korábbi workflow-feltöltési 403 kockázat miatt élesítés előtt külön ellenőrizni kell a GitHub jogosultságot.

## Ami GitHubon megy Apple-fiók nélkül

1. iOS konfiguráció és kód előkészítése.
2. Typecheck és tesztek.
3. Expo prebuild iOS projektre.
4. macOS runneren unsigned/szimulátor build fordítása. Ez bizonyítja, hogy a kód iOS-en fordul, de valódi iPhone-ra nem telepíthető tesztelőknek.
5. Később, Apple secrets megléte esetén aláírt archive/IPA készítése és TestFlight feltöltés automatizálása.

## Amihez Apple-fiók kell

1. Apple Developer Program tagság. Ára jellemzően **99 USD/év**, régiótól függően helyi pénznemben; fizetés előtt az Apple felületén kell ellenőrizni a pontos összeget.
2. Bundle ID regisztrálása: `com.vorqyne.app`.
3. Apple Distribution tanúsítvány és provisioning profile.
4. App Store Connect alkalmazásrekord.
5. TestFlight feltöltéshez App Store Connect API kulcs vagy EAS által kezelt Apple hitelesítés.
6. Külső tesztelőknél az első build Apple beta review-n megy át; belső tesztelők az App Store Connect csapat tagjai lehetnek.

Források:
- Expo TestFlight: https://docs.expo.dev/submit/testflight/
- Expo iOS submit: https://docs.expo.dev/submit/ios/
- GitHub Apple tanúsítvány macOS runneren: https://docs.github.com/en/enterprise-server@3.12/actions/use-cases-and-examples/deploying/installing-an-apple-certificate-on-macos-runners-for-xcode-development

## Két lehetséges buildút

### A) EAS Build + TestFlight (ajánlott)

GitHubon tároljuk a kódot, EAS készíti az iOS buildet, majd `eas submit --platform ios` tölti fel TestFlightra. Első alkalommal Ákosnak kell bejelentkeznie az Apple Developer fiókba és jóváhagynia a tanúsítvány/profil létrehozását. Apple ID-t vagy jelszót chatben nem kérünk.

### B) GitHub Actions macOS runner + TestFlight

GitHub macOS runner fordít Xcode-dal. Aláíráshoz GitHub Secretsbe kell tenni a `.p12` tanúsítványt, jelszavát, provisioning profile-t és App Store Connect API kulcsot. Ez működik, de több karbantartást igényel, és a workflow feltöltésénél a korábbi 403 kockázatot kezelni kell.

## TestFlight tesztelői folyamat

1. Ákos Apple Developer tagságot vásárol, ha jóváhagyja a költséget.
2. Létrejön az App Store Connect app és az első aláírt iOS build.
3. Belső tesztelők azonnal kaphatják; külső tesztelők e-mail meghívót vagy nyilvános TestFlight linket kapnak az első beta review után.
4. A tesztelő telepíti a TestFlight alkalmazást, elfogadja a meghívót, onnan telepíti a VORQYNE-t.
5. Minden TestFlight build korlátozott ideig érhető el, ezért rendszeres új build kell hosszabb teszteléshez.

## Jóváhagyandó következő lépések

1. Döntés: EAS vagy GitHub Actions buildút.
2. Apple Developer tagság megvásárlása Ákos által, ha vállalja az éves díjat.
3. Első iOS build és TestFlight feltöltés csak ezután.
