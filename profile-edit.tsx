import {useTr} from '@/lib/i18n/translations';
import {useAppTheme} from '@/lib/appTheme';
import React,{useEffect,useState} from 'react';
import {SafeAreaView,View,Text,TextInput,TouchableOpacity,Image,Alert,ActivityIndicator} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {router} from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {LinearGradient} from 'expo-linear-gradient';
import {C} from '@/lib/theme';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import {displayAvatarUri} from '@/lib/avatarIdentity';
import {Screen,H,GlassCard,GlowButton} from '@/components/PremiumUI';
import {supabase} from './supabase';
import {reservedProfileNameError} from '@/lib/profileName';

const field={minHeight:50,borderRadius:14,borderWidth:1,borderColor:'rgba(157,78,221,0.55)',backgroundColor:'rgba(13,17,38,0.92)',paddingHorizontal:14,color:C.white,marginBottom:12,fontSize:14} as const;
export default function ProfileEdit(){ const tr=useTr();
 useAppTheme();
 const [userId,setUserId]=useState<string|null>(null);
 const [username,setUsername]=useState('');
 const [displayName,setDisplayName]=useState('');
 const [bio,setBio]=useState('');
 const [avatarUrl,setAvatarUrl]=useState<string|null>(null);
 const [role,setRole]=useState<string|null>(null);
 const [avatarUri,setAvatarUri]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 useEffect(()=>{let alive=true;(async()=>{try{const {data,error}=await supabase.auth.getSession();if(error)throw error;const user=data.session?.user;if(!user){router.replace('/login');return;}const {data:p,error:pe}=await supabase.from('profiles').select('username,display_name,avatar_url,bio,role').eq('id',user.id).maybeSingle();if(pe)throw pe;if(!alive)return;setUserId(user.id);setUsername(p?.username||user.user_metadata?.username||'');setDisplayName(p?.display_name||user.user_metadata?.display_name||'');setAvatarUrl(p?.avatar_url||null);setRole(p?.role||null);setBio((p?.bio||'').replace(/\s+([.!?])/g,'$1').replace(/([.!?])([A-ZÁÉÍÓÖŐÚÜŰ])/g,'$1 $2'));}catch(e){Alert.alert('Profil betöltése',e instanceof Error?e.message:'Hiba történt.');}finally{if(alive)setLoading(false);}})();return()=>{alive=false;};},[]);
 async function chooseAvatar(){const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted){Alert.alert('Engedély szükséges',tr("A profilkép kiválasztásához engedélyezd a galéria elérését."));return;}const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.88});if(!result.canceled&&result.assets[0])setAvatarUri(result.assets[0].uri);}
 async function save(){if(!userId)return;const cleanUser=username.trim().replace(/^@/,'');const cleanName=displayName.trim();if(cleanUser.length<3||cleanUser.length>24||!/^[a-zA-Z0-9_]+$/.test(cleanUser)){Alert.alert('Hibás felhasználónév',tr("3–24 karakter, angol betűk, számok és aláhúzás."));return;}if(cleanName.length<2||cleanName.length>30){Alert.alert('Hibás becenév','2–30 karakter lehet.');return;}const reservedError=reservedProfileNameError(cleanUser,cleanName,role);if(reservedError){Alert.alert('Védett név',reservedError);return;}if(bio.length>160){Alert.alert('Túl hosszú bemutatkozás',tr("Legfeljebb 160 karaktert írj."));return;}setSaving(true);try{const {data:available,error:availabilityError}=await supabase.rpc('vorqyne_username_available',{p_username:cleanUser,p_user_id:userId});if(availabilityError)throw availabilityError;if(available!==true){Alert.alert('Foglalt felhasználónév',tr("Ez a felhasználónév már másé."));return;}let finalAvatar=avatarUrl;if(avatarUri){const response=await fetch(avatarUri);const buffer=await response.arrayBuffer();const ext=avatarUri.toLowerCase().endsWith('.png')?'png':'jpg';const path=userId+'/'+Date.now()+'.'+ext;const {error:uploadError}=await supabase.storage.from('avatars').upload(path,buffer,{contentType:ext==='png'?'image/png':'image/jpeg',upsert:true});if(uploadError)throw uploadError;const {data:publicData}=supabase.storage.from('avatars').getPublicUrl(path);finalAvatar=publicData.publicUrl;}const {error}=await supabase.from('profiles').update({username:cleanUser,display_name:cleanName,bio:bio.trim(),avatar_url:finalAvatar}).eq('id',userId);if(error)throw error;await supabase.auth.updateUser({data:{username:cleanUser,display_name:cleanName,bio:bio.trim()}});Alert.alert('Mentve',tr("A profilod frissült."));router.back();}catch(e){Alert.alert('Mentés sikertelen',e instanceof Error?e.message:'Ismeretlen hiba.');}finally{setSaving(false);}}
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
  <TouchableOpacity onPress={()=>router.back()} style={{height:48,flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chevron-back" size={24} color={C.white}/><Text style={{color:C.white,fontWeight:'800'}}>Vissza a profilhoz</Text></TouchableOpacity>
  <H title="Profil szerkesztése" sub="Állítsd be, hogyan jelenj meg a VORQYNE közösségében."/>
  {loading?<ActivityIndicator color={C.purple}/>:<>
   <GlassCard>
    <View style={{alignItems:'center',paddingVertical:8}}>
     <TouchableOpacity onPress={chooseAvatar} activeOpacity={0.85}>
      {/* Ugyanaz a megjelenítés, mint az adatlapon: owner
          esetén szárnyas V logó kerettel, másoknál a saját profilkép.
          A feltöltött fotó megmarad az adatbázisban, mentéskor nem
          írjuk felül. Újonnan kiválasztott kép előnézete látszik. */}
      <View style={{width:208,height:208,alignItems:'center',justifyContent:'center',overflow:'visible'}}>
       {avatarUri?<LinearGradient colors={['#F2DCA8','#DDBB72','#B98A3E']} style={{width:124,height:124,borderRadius:62,padding:4,alignItems:'center',justifyContent:'center'}}><Image source={{uri:avatarUri}} style={{width:116,height:116,borderRadius:58}}/></LinearGradient>:<AvatarWithFrame size={116} uri={displayAvatarUri({role,username,avatar_url:avatarUrl})} name={displayName} userId={userId}/>}
      </View>
      <View style={{position:'absolute',right:8,bottom:8,width:38,height:38,borderRadius:19,backgroundColor:'#1B2142',alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:C.bg}}><Ionicons name="camera" size={18} color="white"/></View>
     </TouchableOpacity>
     <Text style={{color:C.cyan,fontWeight:'800',fontSize:12,marginTop:10}}>{tr("Profilkép módosítása")}</Text>
    </View>
    <Text style={{color:C.muted,fontSize:11,marginBottom:5}}>{tr("Felhasználónév · 3–24 karakter")}</Text>
    <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" maxLength={24} style={field}/>
    <Text style={{color:C.muted,fontSize:11,marginBottom:5}}>{tr("Becenév · 2–30 karakter")}</Text>
    <TextInput value={displayName} onChangeText={setDisplayName} maxLength={30} style={field}/>
    <Text style={{color:C.muted,fontSize:11,marginBottom:5}}>{tr("Bemutatkozás · legfeljebb 160 karakter")}</Text>
    <TextInput value={bio} onChangeText={setBio} multiline maxLength={160} textAlignVertical="top" style={[field,{minHeight:100,paddingTop:12}]}/>
    <Text style={{color:C.muted,fontSize:10,textAlign:'right',marginTop:-7,marginBottom:10}}>{bio.length}/160</Text>
    {saving?<ActivityIndicator color={C.purple}/>:<GlowButton title="VÁLTOZTATÁSOK MENTÉSE" onPress={save} icon="checkmark-circle"/>}
   </GlassCard>
  </>}
 </Screen></SafeAreaView>;
}