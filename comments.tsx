import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { Stack, useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import VorqyneDialog from '@/components/VorqyneDialog';

type Comment = { id: string; body: string; created_at: string; user_id: string; avatar_url?: string|null; author_name?: string };
export default function Comments() {
  const { postId } = useLocalSearchParams<{ postId?: string }>();
  const [items, setItems] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [myId,setMyId]=useState<string|null>(null);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [menu,setMenu]=useState<{title:string;message?:string;options:any[]}|null>(null);
  useEffect(()=>{supabase.auth.getUser().then(({data})=>setMyId(data.user?.id??null));},[]);
  async function persist(next:Comment[]){setItems(next);if(postId?.startsWith('movie-'))await AsyncStorage.setItem('@vorqyne/comments-'+postId,JSON.stringify(next));}
  function longPress(item:Comment){
    if(item.user_id===myId){
      setMenu({title:'Saját hozzászólás',message:item.body,options:[
        {label:'Módosítás',icon:'create-outline',onPress:()=>{setBody(item.body);setEditingId(item.id);}},
        {label:'Törlés',icon:'trash-outline',destructive:true,onPress:async()=>{await persist(items.filter(x=>x.id!==item.id));if(postId&&!postId.startsWith('movie-'))await supabase.from('comments').delete().eq('id',item.id);}},
      ]});
    } else {
      setMenu({title:'Hozzászólás',message:item.body,options:[
        {label:'Válasz',icon:'arrow-undo-outline',onPress:()=>setBody('@VORQYNE-tag ')},
        {label:'Jelentés',icon:'flag-outline',destructive:true,onPress:()=>report(item)},
      ]});
    }
  }
  function report(item:Comment){
    const cats=['Zaklatás','Gyűlöletbeszéd','Spam','Csalás','Szexuális tartalom','Erőszak','Egyéb'];
    setMenu({title:'Jelentés oka',message:'Válassz kategóriát',options:cats.map(c=>({label:c,icon:'flag-outline',onPress:async()=>{
      const {data:auth}=await supabase.auth.getUser();
      const {error}=await supabase.from('complaints').insert({reporter_id:auth.user?.id,reported_user_id:item.user_id,content_type:'comment',content_id:item.id,category:c,details:c==='Egyéb'?(body.trim()||item.body):item.body,link:'vorqyne://comments?postId='+postId});
      setMenu({title:error?'Nem sikerült':'Jelentés elküldve',message:error?error.message:'Köszönjük, az OWNER megkapta a bejelentést.',options:[{label:'Rendben',icon:'checkmark',onPress:()=>{}}]});
    }}))});
  }
  async function load() {
    if (!postId) { setLoading(false); return; }
    if (postId.startsWith('movie-')) { const raw=await AsyncStorage.getItem('@vorqyne/comments-'+postId); const rows:Comment[]=raw?JSON.parse(raw):[];
      const ids=[...new Set(rows.map(r=>r.user_id))];
      if(ids.length){ const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id',ids);
        const byId=new Map((profiles??[]).map((pr:any)=>[pr.id,pr]));
        rows.forEach(r=>{const pr=byId.get(r.user_id); r.avatar_url=pr?.avatar_url||null; r.author_name=pr?.username?'@'+pr.username:(pr?.display_name||'VORQYNE-tag');}); }
      setItems(rows); setLoading(false); return; }
    const { data, error } = await supabase.from('comments').select('id,body,created_at,user_id').eq('post_id', postId).order('created_at', { ascending: true });
    if (error) Alert.alert('Kommentek', error.message);
    else { const rows=(data ?? []) as Comment[]; const ids=[...new Set(rows.map(r=>r.user_id))];
      if(ids.length){ const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id',ids);
        const byId=new Map((profiles??[]).map((pr:any)=>[pr.id,pr]));
        rows.forEach(r=>{const pr=byId.get(r.user_id); r.avatar_url=pr?.avatar_url||null; r.author_name=pr?.username?'@'+pr.username:(pr?.display_name||'VORQYNE-tag');}); }
      setItems(rows); }
    setLoading(false);
  }
  useEffect(() => { setLoading(true); load(); }, [postId]);
  async function send() {
    const text = body.trim();
    if (!postId || !text || sending) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { Alert.alert('Bejelentkezés szükséges', 'Kommenteléshez jelentkezz be.'); return; }
    if (editingId) { const next=items.map(x=>x.id===editingId?{...x,body:text}:x); await persist(next); if(!postId.startsWith('movie-'))await supabase.from('comments').update({body:text}).eq('id',editingId); setBody(''); setEditingId(null); return; }
    if (postId.startsWith('movie-')) { const item={id:String(Date.now()),body:text,created_at:new Date().toISOString(),user_id:auth.user.id}; const next=[...items,item]; setItems(next); setBody(''); await AsyncStorage.setItem('@vorqyne/comments-'+postId,JSON.stringify(next)); return; }
    setSending(true);
    const { error } = await supabase.from('comments').insert({ post_id: postId, user_id: auth.user.id, body: text });
    setSending(false);
    if (error) Alert.alert('Nem sikerült elküldeni', error.message);
    else { setBody(''); await load(); }
  }
  return <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'flex-end' }}>
    <Stack.Screen options={{ headerShown: false, presentation: 'transparentModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: 'transparent' } }}/>
    <Pressable onPress={() => router.back()} style={{ flex: 1 }}/>
    <View style={{ height: postId ? '72%' : '42%', backgroundColor: '#0B0F1C', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: '#6D4A9D', overflow: 'hidden' }}>
      <View style={{ alignSelf: 'center', width: 42, height: 4, borderRadius: 4, backgroundColor: '#667085', marginTop: 9, marginBottom: 8 }}/>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#FFFFFF18' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color: 'white', fontSize: 18, fontWeight: '900' }}>Kommentek</Text><Text style={{ color: '#A8B0C4' }}>{items.length}</Text></View>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 5 }}><Ionicons name="close" size={25} color="white"/></TouchableOpacity>
      </View>
      {!postId ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 25 }}>
        <Ionicons name="chatbubble-ellipses-outline" size={38} color={C.purple}/>
        <Text style={{ color: 'white', fontWeight: '800', marginTop: 12, textAlign: 'center' }}>Nincs kiválasztott videó</Text>
        <Text style={{ color: C.muted, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>Nyiss meg egy közzétett videót, majd annak komment ikonjával lépj be a hozzászólásokhoz.</Text>
      </View> : <>
        {loading ? <ActivityIndicator color={C.purple} style={{ flex: 1 }}/> :
          <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={{ padding: 16, flexGrow: 1 }} ListEmptyComponent={<Text style={{ color: C.muted, textAlign: 'center', marginTop: 32 }}>Még nincs hozzászólás. Légy te az első!</Text>} renderItem={({ item }) =>
            <TouchableOpacity delayLongPress={3000} onLongPress={()=>longPress(item)} style={{ paddingVertical: 11, borderBottomWidth: 1, borderColor: '#FFFFFF12', flexDirection:'row', gap:10 }}><AvatarWithFrame size={34} uri={item.avatar_url} name={item.author_name||"V"} userId={item.user_id}/><View style={{flex:1}}><Text style={{ color: C.cyan, fontWeight: '800', fontSize: 12 }}>{item.author_name||'VORQYNE-tag'}</Text><Text style={{ color: 'white', marginTop: 4, lineHeight: 20 }}>{item.body}</Text></View></TouchableOpacity>} />}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, paddingBottom: 34, borderTopWidth: 1, borderColor: '#FFFFFF18', gap: 8 }}>
            <TextInput value={body} onChangeText={setBody} placeholder="Írj hozzászólást..." placeholderTextColor={C.muted} multiline style={{ flex: 1, color: 'white', backgroundColor: '#171D2C', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 90 }}/>
            <TouchableOpacity onPress={send} disabled={sending || !body.trim()} style={{ padding: 10 }}><Ionicons name="send" size={22} color={body.trim() ? C.purple : C.muted}/></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </>}
    </View>
    {!!menu&&<VorqyneDialog visible title={menu.title} message={menu.message} options={menu.options} onClose={()=>setMenu(null)}/>}
  </View>;
}