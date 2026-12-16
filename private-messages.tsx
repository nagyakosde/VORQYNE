import React,{useEffect,useState} from 'react';
import {SafeAreaView,ScrollView,View,Text,TextInput,TouchableOpacity,Alert} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {router,useLocalSearchParams} from 'expo-router';
import {C} from '@/lib/theme';
import {GlassCard} from '@/components/PremiumUI';
import {supabase} from './supabase';
export default function PrivateMessages(){
 const params=useLocalSearchParams<{postId?:string}>();
 const [username,setUsername]=useState('');const [body,setBody]=useState(params.postId?'Nézd meg ezt a videót a VORQYNE-on!':'');
 const [rows,setRows]=useState<any[]>([]);
 async function load(){const {data:auth}=await supabase.auth.getUser();if(!auth.user)return;
  const {data}=await supabase.from('direct_messages').select('*').or(`sender_id.eq.${auth.user.id},recipient_id.eq.${auth.user.id}`).order('created_at',{ascending:false}).limit(50);
  setRows(data??[]);}
 useEffect(()=>{void load();},[]);
 async function send(){const {data:auth}=await supabase.auth.getUser();if(!auth.user)return;
  const name=username.replace('@','').trim().toLowerCase();
  const {data:profile}=await supabase.from('profiles').select('id').eq('username',name).maybeSingle();
  if(!profile){Alert.alert('Privát üzenet','Nem található ilyen felhasználó.');return;}
  const {error}=await supabase.from('direct_messages').insert({sender_id:auth.user.id,recipient_id:profile.id,body,post_id:params.postId||null});
  if(error)Alert.alert('Privát üzenet',error.message);else{setBody('');void load();}}
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><ScrollView contentContainerStyle={{padding:18}}>
 <TouchableOpacity onPress={()=>router.back()}><Ionicons name="chevron-back" size={26} color="white"/></TouchableOpacity>
 <Text style={{color:'white',fontSize:28,fontWeight:'900',marginVertical:16}}>Privát üzenetek</Text>
 <TextInput value={username} onChangeText={setUsername} placeholder="@felhasználónév" placeholderTextColor={C.muted} autoCapitalize="none" style={{color:'white',borderWidth:1,borderColor:C.line,borderRadius:16,padding:14,marginBottom:10}}/>
 <TextInput value={body} onChangeText={setBody} placeholder="Üzenet…" placeholderTextColor={C.muted} multiline style={{color:'white',borderWidth:1,borderColor:C.line,borderRadius:16,padding:14,minHeight:70}}/>
 <TouchableOpacity onPress={send} style={{backgroundColor:'#8B35F2',borderRadius:16,padding:15,alignItems:'center',marginVertical:12}}><Text style={{color:'white',fontWeight:'900'}}>Küldés</Text></TouchableOpacity>
 {rows.map(r=><GlassCard key={r.id} style={{padding:14,marginBottom:8}}><Text style={{color:'white'}}>{r.body}</Text></GlassCard>)}
 </ScrollView></SafeAreaView>;
}
