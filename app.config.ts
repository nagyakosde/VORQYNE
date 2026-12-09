const config = {
  name: "VORQYNE",
  slug: "vorqyne",
  scheme: "vorqyne",
  version: "0.1.0",
  runtimeVersion: {
    policy: "appVersion"
  },
  updates: {
    url: "https://u.expo.dev/a918a5cb-dc9f-4c96-b0aa-fa980ef98e67",
    fallbackToCacheTimeout: 0
  },
  extra: {
    eas: {
      projectId: "a918a5cb-dc9f-4c96-b0aa-fa980ef98e67"
    }
  },
  orientation: "portrait",
  userInterfaceStyle: "dark",
  newArchEnabled: true,
  plugins: [
    "expo-router",
    "expo-image-picker",
    "expo-video",
    "expo-updates",
    "@livekit/react-native-expo-plugin",
    "@config-plugins/react-native-webrtc"
  ],
  android: {
    package: "com.vorqyne.app",
    permissions: [
      "android.permission.CAMERA",
      "android.permission.RECORD_AUDIO",
      "android.permission.MODIFY_AUDIO_SETTINGS",
      "android.permission.BLUETOOTH_CONNECT"
    ]
  },
  ios: {
    bundleIdentifier: "com.vorqyne.app",
    infoPlist: {
      NSCameraUsageDescription: "A VORQYNE LIVE közvetítéshez kamerahozzáférés szükséges.",
      NSMicrophoneUsageDescription: "A VORQYNE LIVE közvetítéshez mikrofonhozzáférés szükséges."
    }
  }
};

export default config;