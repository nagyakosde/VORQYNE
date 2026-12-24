import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  // These required fields are also present in app.json; repeat them here so
  // the dynamic config satisfies ExpoConfig's stricter TypeScript types.
  name: config.name ?? "VORQYNE",
  slug: config.slug ?? "vorqyne",
  version: config.version ?? "0.1.0",
  scheme: config.scheme ?? "vorqyne",
  runtimeVersion: {
    policy: "appVersion"
  },
  updates: {
    url: "https://u.expo.dev/a918a5cb-dc9f-4c96-b0aa-fa980ef98e67",
    fallbackToCacheTimeout: 0,
    // A Gradle/GitHub Actions APK nem EAS build, ezért a csatornát itt kell
    // rögzíteni: enélkül az app nem küld expo-channel-name fejlécet, és az
    // update szerver nem ad neki OTA-t. EAS preview profil csatornája is ez.
    requestHeaders: {
      "expo-channel-name": "preview"
    }
  },
  extra: {
    ...config.extra,
    // Kai by k-ID publishable key only (kgp_test_/kgp_live_). Set via
    // EXPO_PUBLIC_KAI_PUBLISHABLE_KEY in EAS/env; empty = declaration
    // fallback. The secret key never belongs in client config.
    kaiPublishableKey: process.env.EXPO_PUBLIC_KAI_PUBLISHABLE_KEY ?? "",
    eas: {
      ...config.extra?.eas,
      projectId: "a918a5cb-dc9f-4c96-b0aa-fa980ef98e67"
    }
  },
  plugins: [
    ...(config.plugins ?? []),
    "expo-updates"
  ]
});
