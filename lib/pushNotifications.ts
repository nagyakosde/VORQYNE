import {Platform} from 'react-native';
import Constants from 'expo-constants';
import {supabase} from '../supabase';

// Push előkészítés: expo-notifications natív modul a 0.4.14 buildben még
// nincs benne, ezért dinamikus importtal töltjük; hiányában őszintén
// native_module_missing eredményt ad, nem hibázik. Új natív build után
// (plugin + POST_NOTIFICATIONS engedély app.json-ban előkészítve)
// a token regisztráció automatikusan él.
let handlerSet=false;
async function loadNotifications(){
  try{return await import('expo-notifications' as any);}catch{return null;}
}
export async function registerPushTokenIfAvailable(){
  if(Platform.OS==='web') return {ok:false,reason:'web'};
  try{
    const Notifications=await loadNotifications();
    if(!Notifications?.getExpoPushTokenAsync) return {ok:false,reason:'native_module_missing'};
    if(!handlerSet&&Notifications.setNotificationHandler){
      Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowAlert:true,shouldPlaySound:false,shouldSetBadge:true})});
      handlerSet=true;
    }
    if(Platform.OS==='android'&&Notifications.setNotificationChannelAsync){
      await Notifications.setNotificationChannelAsync('vorqyne',{name:'VORQYNE',importance:Notifications.AndroidImportance?.DEFAULT??3});
    }
    const existing=await Notifications.getPermissionsAsync();
    const perm=existing.status==='granted'?existing:await Notifications.requestPermissionsAsync();
    if(perm.status!=='granted') return {ok:false,reason:'permission_denied'};
    const projectId=(Constants as any)?.expoConfig?.extra?.eas?.projectId;
    const token=await Notifications.getExpoPushTokenAsync(projectId?{projectId}:undefined);
    const {data:auth}=await supabase.auth.getUser();
    if(!auth.user||!token?.data) return {ok:false,reason:'no_user_or_token'};
    const {error}=await supabase.from('push_tokens').upsert({user_id:auth.user.id,token:token.data,platform:Platform.OS},{onConflict:'token'});
    return {ok:!error,reason:error?.message};
  }catch(e:any){return {ok:false,reason:e?.message||'unknown'};}
}
export async function unregisterPushToken(){
  if(Platform.OS==='web') return;
  try{
    const Notifications=await loadNotifications();
    if(!Notifications?.getExpoPushTokenAsync) return;
    const projectId=(Constants as any)?.expoConfig?.extra?.eas?.projectId;
    const token=await Notifications.getExpoPushTokenAsync(projectId?{projectId}:undefined);
    if(token?.data) await supabase.from('push_tokens').delete().eq('token',token.data);
  }catch{/* kijelentkezést nem blokkoljuk */}
}
