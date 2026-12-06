import type { ExpoConfig } from "expo/config";
const config: ExpoConfig = { name:"VORQYNE", slug:"vorqyne", scheme:"vorqyne", version:"0.1.0", orientation:"portrait", userInterfaceStyle:"dark", plugins:["expo-router","expo-image-picker","expo-video"], android:{package:"com.vorqyne.app"}, ios:{bundleIdentifier:"com.vorqyne.app"} };
export default config;
