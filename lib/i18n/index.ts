import { NativeModules, Platform } from 'react-native';
import { EUROPEAN_LANGUAGES, LanguageCode } from './languages';
export function deviceLanguage(): LanguageCode {
 const locale = Platform.OS==='ios'
  ? NativeModules.SettingsManager?.settings?.AppleLocale || NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
  : NativeModules.I18nManager?.localeIdentifier;
 const code = String(locale||'hu').slice(0,2).toLowerCase();
 return (EUROPEAN_LANGUAGES.some(l=>l.code===code)?code:'en') as LanguageCode;
}
export { EUROPEAN_LANGUAGES };
