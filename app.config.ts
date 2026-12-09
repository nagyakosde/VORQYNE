import type { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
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