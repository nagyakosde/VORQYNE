# VORQYNE – indítás telefonról

## GitHub Codespaces + Expo Go

1. Nyisd meg a GitHub-repót: https://github.com/nagyakosde/VORQYNE
2. Válaszd a **Code → Codespaces → Create codespace on main** lehetőséget.
3. Várd meg, amíg a fejlesztői környezet telepíti a függőségeket.
4. A terminálban futtasd:

```bash
npx expo start --tunnel
```

5. Ha megjelenik az Expo QR-kód, nyisd meg az Expo Go alkalmazást a telefonodon, és olvasd be.
6. Ha az Expo Go nem tud csatlakozni, küldd el a terminálban megjelenő hibaüzenetet.

## Fontos

- A Codespaces felhős fejlesztői környezet; a telefonod böngészőjéből is megnyitható.
- Az első indításkor a függőségek telepítése több percig tarthat.
- Az Expo Go nem helyettesíti a natív development buildet. A natív LIVE, audio és egyéb natív modulok később külön buildet igényelhetnek.
- A Supabase publikus URL és publishable kulcs a kliensben használható; service-role vagy secret kulcsot soha ne tegyél a mobilalkalmazásba.
- A regisztráció és a bejelentkezés valós készüléken még tesztelendő.
