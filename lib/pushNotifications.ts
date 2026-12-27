import {Platform} from 'react-native';
import {supabase} from '../supabase';

// Push előkészítés: expo-notifications natív modul nincs a 0.4.14 buildben,
// ezért OTA-ban nem töltjük be. Új natív build után itt regisztrálható token.
export async function registerPushTokenIfAvailable(){
  if(Platform.OS==='web') return {ok:false,reason:'web'};
  try{
    const Notifications=await import('expo-notifications' as any).catch(()=>null);
    if(!Notifications?.getExpoPushTokenAsync) return {ok:false,reason:'native_module_missing'};
    const perm=await Notifications.requestPermissionsAsync();
    if(perm.status!=='granted') return {ok:false,reason:'permission_denied'};
    const token=await Notifications.getExpoPushTokenAsync();
    const {data:auth}=await supabase.auth.getUser();
    if(!auth.user||!token?.data) return {ok:false,reason:'no_user_or_token'};
    const {error}=await supabase.from('push_tokens').upsert({user_id:auth.user.id,token:token.data,platform:Platform.OS},{onConflict:'token'});
    return {ok:!error,reason:error?.message};
  }catch(e:any){return {ok:false,reason:e?.message||'unknown'};}
}
