import appJson from "./app.json";

const baseConfig = appJson.expo;

const config = {
  ...baseConfig,
  runtimeVersion: {
    policy: "appVersion"
  },
  updates: {
    url: "https://u.expo.dev/a918a5cb-dc9f-4c96-b0aa-fa980ef98e67",
    fallbackToCacheTimeout: 0
  },
  extra: {
    ...baseConfig.extra,
    eas: {
      projectId: "a918a5cb-dc9f-4c96-b0aa-fa980ef98e67"
    }
  },
  plugins: [
    ...(baseConfig.plugins ?? []),
    "expo-updates"
  ]
};

export default config;