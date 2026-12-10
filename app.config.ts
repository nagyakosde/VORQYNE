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
    fallbackToCacheTimeout: 0
  },
  extra: {
    ...config.extra,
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
