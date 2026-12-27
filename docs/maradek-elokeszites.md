# VORQYNE maradék előkészítés (2026-12-27)

## 1) Backend follow-up migráció aktiválása — Ákos jóváhagyásával
Fájl: supabase/migrations/202612270002_audit_followup.sql
Supabase Dashboard → projekt hkbebfghjctlymalgcvc → SQL Editor → teljes fájl futtatása.
Várt: "Success. No rows returned".
Bizonyítás: push_tokens, follow_requests táblák léteznek; age_assurance kai_* oszlopok;
moderation_email_outbox attempts/next_retry_at/last_error oszlopok.
Megjegyzés: profiles.is_private, age_assurance.age_band/updated_at már élesben hozzáadva
2026-12-27-én az auditjavító migrációval; a fájl if not exists miatt újra futtatható.

## 2) Push natív build — ingyenes útvonal
Előkészítve: expo-notifications ~58.1.12 + expo-device ~58.0.5 függőség,
expo-notifications plugin és POST_NOTIFICATIONS engedély app.json-ban,
token regisztráció bejelentkezéskor, törlés kijelentkezéskor (lib/pushNotifications.ts).
Következő natív build (GitHub Actions Gradle APK, ingyenes) után a push token
regisztráció automatikusan él; küldéshez szerveroldali Edge Function kell
service-role kulccsal, kliensből másnak push nem küldhető.
Figyelem: új natív modul miatt a következő build runtime verziója változik,
OTA csak az új build telepítése után érkezik arra.

## 3) Kai by k-ID — secret nélkül előkészítve
Edge Function: supabase/functions/kai-claim (KAI_SECRET_KEY hiányában 501, őszinte pending).
Élesítéshez kell Ákos jóváhagyásával: KAI_SECRET_KEY Supabase secret beállítása,
függvény deploy, valódi claim próba, S23 teszt. Secret kliensbe soha.

## 4) Moderációs e-mail — secret nélkül előkészítve
Edge Function: supabase/functions/moderation-email (Resend free tier).
Secret nélkül levelek pending állapotban várnak, nem vesznek el; retry legfeljebb
5 kísérlet, backlog actionId nélkül is feldolgozható.
Élesítéshez kell Ákos jóváhagyásával: RESEND_API_KEY + MODERATION_EMAIL_FROM
Supabase secret, deploy, backlog küldési próba.

## Kötegelt jóváhagyás Ákostól egyszerre kérhető
- Backend follow-up migráció éles aktiválása
- Kai secret beállítása + deploy
- Moderációs e-mail secret beállítása + deploy
- Új natív build indítása push modullal
