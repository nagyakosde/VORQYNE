import {useAppTheme} from '@/lib/appTheme';
import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, Alert, KeyboardAvoidingView, Pressable, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams, router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AvatarWithFrame from '@/components/AvatarWithFrame';
import VorqyneDialog from '@/components/VorqyneDialog';
import { loadOwnerVideoStates, ownerVideoById } from '@/lib/ownerVideos';
import { formatProfileHandle } from '@/lib/profileName';
import { OwnerBadge } from '@/components/OwnerBadge';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { LevelBadge } from '@/components/LevelBadge';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardHeight } from '@/components/KeyboardSafeView';

type Comment = { id: string; body: string; created_at: string; user_id: string; parent_id?: string|null; avatar_url?: string|null; author_name?: string; author_role?: string|null };
export default function Comments() {
 useAppTheme(); const insets = useSafeAreaInsets();
 const { height: windowHeight } = useWindowDimensions();
 const keyboardHeight = useKeyboardHeight();
  const { postId } = useLocalSearchParams<{ postId?: string }>();
  const [items, setItems] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [myId,setMyId]=useState<string|null>(null);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [replyTo,setReplyTo]=useState<Comment|null>(null);
  const [likeCounts,setLikeCounts]=useState<Record<string,number>>({});
  const [myLikes,setMyLikes]=useState<string[]>([]);
  const [likesLive,setLikesLive]=useState(false);
  const [reportOther,setReportOther]=useState<Comment|null>(null);
  const [reportText,setReportText]=useState('');
  const [menu,setMenu]=useState<{title:string;message?:string;options:any[]}|null>(null);
  const [videoAuthor,setVideoAuthor]=useState<{id?:string;name:string;title:string;avatar?:string|null;verified?:boolean}|null>(null);
  useEffect(()=>{supabase.auth.getUser().then(({data})=>setMyId(data.user?.id??null));},[]);
  async function persist(next:Comment[]){setItems(next);if(postId?.startsWith('movie-'))await AsyncStorage.setItem('@vorqyne/comments-'+postId,JSON.stringify(next));}
  function startReply(item:Comment){
    setEditingId(null);
    setReplyTo(item.parent_id?items.find(x=>x.id===item.parent_id)||item:item);
  }
  async function doDelete(item:Comment){
    if(postId&&!postId.startsWith('movie-')){const {data,error}=await supabase.from('comments').delete().eq('id',item.id).eq('user_id',myId).select('id');if(error||!data?.length){setMenu({title:'Nem sikerült törölni',message:error?.message||'A hozzászólás nem található.',options:[{label:'Rendben',icon:'checkmark',onPress:()=>{}}]});return;}}
    if(editingId===item.id){setEditingId(null);setBody('');}
    if(replyTo&&(replyTo.id===item.id||replyTo.id===item.parent_id))setReplyTo(null);
    await persist(items.filter(x=>x.id!==item.id&&x.parent_id!==item.id));
  }
  function confirmDelete(item:Comment){
    setMenu({title:'Törlés megerősítése',message:'Biztosan törlöd ezt a hozzászólást? A rá érkezett válaszok is törlődnek.',options:[
      {label:'Törlés',icon:'trash-outline',destructive:true,onPress:()=>{void doDelete(item);}},
      {label:'Mégsem',icon:'close',onPress:()=>{}},
    ]});
  }
  function longPress(item:Comment){
    if(item.user_id===myId){
      setMenu({title:'Saját hozzászólás',message:item.body,options:[
        {label:'Válasz',icon:'arrow-undo-outline',onPress:()=>startReply(item)},
        {label:'Módosítás',icon:'create-outline',onPress:()=>{setReplyTo(null);setBody(item.body);setEditingId(item.id);}},
        {label:'Törlés',icon:'trash-outline',destructive:true,onPress:()=>confirmDelete(item)},
      ]});
    } else {
      setMenu({title:'Hozzászólás',message:item.body,options:[
        {label:'Válasz',icon:'arrow-undo-outline',onPress:()=>startReply(item)},
        {label:'Jelentés',icon:'flag-outline',destructive:true,onPress:()=>report(item)},
      ]});
    }
  }
  async function loadLikes(rows:Comment[]){
    if(!postId||!rows.length){setLikeCounts({});setMyLikes([]);return;}
    if(postId.startsWith('movie-')){
      try{const raw=await AsyncStorage.getItem('@vorqyne/comment-likes-'+postId);const saved=raw?JSON.parse(raw):{};setLikeCounts(saved.counts||{});setMyLikes(saved.mine||[]);setLikesLive(true);}catch{setLikeCounts({});setMyLikes([]);setLikesLive(true);}
      return;
    }
    const {data:auth}=await supabase.auth.getUser();
    const {data,error}=await supabase.from('comment_likes').select('comment_id,user_id').in('comment_id',rows.map(r=>r.id));
    if(error){setLikeCounts({});setMyLikes([]);setLikesLive(false);return;}
    const counts:Record<string,number>={};const mine:string[]=[];
    (data??[]).forEach((r:any)=>{counts[r.comment_id]=(counts[r.comment_id]||0)+1;if(auth.user&&r.user_id===auth.user.id)mine.push(r.comment_id);});
    setLikeCounts(counts);setMyLikes(mine);setLikesLive(true);
  }
  async function toggleLike(item:Comment){
    if(!myId){Alert.alert('Bejelentkezés szükséges','Kedveléshez jelentkezz be.');return;}
    const liked=myLikes.includes(item.id);
    const prevMine=myLikes;const prevCounts=likeCounts;
    const nextMine=liked?myLikes.filter(x=>x!==item.id):[...myLikes,item.id];
    const nextCounts={...likeCounts,[item.id]:Math.max(0,(likeCounts[item.id]||0)+(liked?-1:1))};
    setMyLikes(nextMine);setLikeCounts(nextCounts);
    if(!postId)return;
    if(postId.startsWith('movie-')){await AsyncStorage.setItem('@vorqyne/comment-likes-'+postId,JSON.stringify({counts:nextCounts,mine:nextMine}));return;}
    const res=liked?await supabase.from('comment_likes').delete().eq('comment_id',item.id).eq('user_id',myId):await supabase.from('comment_likes').insert({comment_id:item.id,user_id:myId});
    if(res.error){setMyLikes(prevMine);setLikeCounts(prevCounts);if(likesLive)Alert.alert('Nem sikerült',res.error.message);}
  }
  async function submitReport(item:Comment,category:string,details:string){
    const {data:auth}=await supabase.auth.getUser();
    if(!auth.user){setMenu({title:'Bejelentkezés szükséges',message:'Jelentéshez jelentkezz be.',options:[{label:'Rendben',icon:'checkmark',onPress:()=>{}}]});return;}
    const clean=details.trim().slice(0,1000);
    if(!clean){setMenu({title:'Hiányzó indoklás',message:'Írd le saját szavaiddal, mi a probléma.',options:[{label:'Rendben',icon:'checkmark',onPress:()=>{}}]});return;}
    const {error}=await supabase.from('complaints').insert({reporter_id:auth.user.id,reported_user_id:item.user_id,content_type:'comment',content_id:item.id,category,details:clean,link:'vorqyne://comments?postId='+postId});
    setMenu({title:error?'Nem sikerült':'Jelentés elküldve',message:error?error.message:'Köszönjük, az OWNER megkapta a bejelentést.',options:[{label:'Rendben',icon:'checkmark',onPress:()=>{}}]});
  }
  function report(item:Comment){
    const cats=['Zaklatás','Gyűlöletbeszéd','Spam','Csalás','Szexuális tartalom','Erőszak','Egyéb'];
    setMenu({title:'Jelentés oka',message:'Válassz kategóriát',options:cats.map(c=>({label:c,icon:'flag-outline',onPress:()=>{
      if(c==='Egyéb'){setReportText('');setReportOther(item);}
      else void submitReport(item,c,item.body);
    }}))});
  }
  async function load() {
    if (!postId) { setLoading(false); return; }
    const movie = ownerVideoById(postId);
    if (movie) {
      const { data: auth } = await supabase.auth.getUser();
      const state = await loadOwnerVideoStates(supabase, auth.user?.id ?? null);
      const effective = state.videos[movie.index];
      setVideoAuthor({ id: state.owner?.id, name: formatProfileHandle(state.owner), title: effective.canView ? effective.title : 'Nem elérhető videó', avatar: state.owner?.avatar_url, verified: true });
    } else {
      const { data: post } = await supabase.from('posts').select('user_id,caption').eq('id', postId).maybeSingle();
      if (post?.user_id) {
        const { data: profile } = await supabase.from('profiles').select('id,username,display_name,avatar_url,role').eq('id', post.user_id).maybeSingle();
        if (profile) setVideoAuthor({ id: profile.id, name: formatProfileHandle(profile), title: post.caption || 'VORQYNE-videó', avatar: profile.avatar_url, verified: profile.role === 'owner' });
      }
    }
    if (postId.startsWith('movie-')) { const raw=await AsyncStorage.getItem('@vorqyne/comments-'+postId); const rows:Comment[]=raw?JSON.parse(raw):[];
      const ids=[...new Set(rows.map(r=>r.user_id))];
      if(ids.length){ const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id',ids);
        const byId=new Map((profiles??[]).map((pr:any)=>[pr.id,pr]));
        rows.forEach(r=>{const pr=byId.get(r.user_id); r.avatar_url=pr?.avatar_url||null; r.author_name=formatProfileHandle(pr); r.author_role=pr?.role||null;}); }
      setItems(rows); await loadLikes(rows); setLoading(false); return; }
    const { data, error } = await supabase.from('comments').select('id,body,created_at,user_id,parent_id').eq('post_id', postId).order('created_at', { ascending: true });
    if (error) Alert.alert('Kommentek', error.message);
    else { const rows=(data ?? []) as Comment[]; const ids=[...new Set(rows.map(r=>r.user_id))];
      if(ids.length){ const {data:profiles}=await supabase.from('profiles').select('id,username,display_name,avatar_url,role').in('id',ids);
        const byId=new Map((profiles??[]).map((pr:any)=>[pr.id,pr]));
        rows.forEach(r=>{const pr=byId.get(r.user_id); r.avatar_url=pr?.avatar_url||null; r.author_name=formatProfileHandle(pr); r.author_role=pr?.role||null;}); }
      setItems(rows); await loadLikes(rows); }
    setLoading(false);
  }
  useEffect(() => { setLoading(true); load(); }, [postId]);
  async function send() {
    const text = body.trim();
    if (!postId || !text || sending) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { Alert.alert('Bejelentkezés szükséges', 'Kommenteléshez jelentkezz be.'); return; }
    if (editingId) { if(!postId.startsWith('movie-')){const {data,error}=await supabase.from('comments').update({body:text}).eq('id',editingId).eq('user_id',auth.user.id).select('id');if(error||!data?.length){Alert.alert('Nem sikerült módosítani',error?.message||'A hozzászólás nem található.');return;}} await persist(items.map(x=>x.id===editingId?{...x,body:text}:x)); setBody(''); setEditingId(null); return; }
    if (postId.startsWith('movie-')) { const item={id:String(Date.now()),body:text,created_at:new Date().toISOString(),user_id:auth.user.id,parent_id:replyTo?.id||null}; const next=[...items,item]; setItems(next); setBody(''); setReplyTo(null); await AsyncStorage.setItem('@vorqyne/comments-'+postId,JSON.stringify(next)); return; }
    setSending(true);
    const { error } = await supabase.from('comments').insert({ post_id: postId, user_id: auth.user.id, body: text, parent_id: replyTo?.id || null });
    setSending(false);
    if (error) Alert.alert('Nem sikerült elküldeni', error.message);
    else { setBody(''); setReplyTo(null); await load(); }
  }
  // Billentyűzet: a fix magasságú alsó panelt a billentyűzet fölé emeljük
  // (Ákos kérése: látszódjon, ahova ír). Nyitott billentyűzetnél a panel a
  // billentyűzet magasságával feljebb ül és annyival alacsonyabb, hogy a
  // fejléc is képernyőn maradjon; bezáráskor a magasság 0-ra áll vissza,
  // nem marad üres sáv. A korábbi, csak az írósort burkoló
  // KeyboardAvoidingView ('height') a fix panelen belül ezt nem tudta.
  const sheetBaseHeight = postId ? windowHeight * 0.72 : windowHeight * 0.42;
  const sheetHeight = keyboardHeight > 0 ? Math.max(sheetBaseHeight - keyboardHeight, windowHeight * 0.34) : sheetBaseHeight;
  return <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'flex-end' }}>
    <Stack.Screen options={{ headerShown: false, presentation: 'transparentModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: 'transparent' } }}/>
    <Pressable onPress={() => router.back()} style={{ flex: 1 }}/>
    <View style={{ height: sheetHeight, marginBottom: keyboardHeight, backgroundColor: C.panel, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, borderColor: '#4A769D', overflow: 'hidden' }}>
      <View style={{ alignSelf: 'center', width: 42, height: 4, borderRadius: 4, backgroundColor: '#667085', marginTop: 9, marginBottom: 8 }}/>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ color:C.white, fontSize: 18, fontWeight: '900' }}>Kommentek</Text><Text style={{ color: C.muted }}>{items.length}</Text></View>
          {!!videoAuthor && <TouchableOpacity onPress={() => videoAuthor.id && videoAuthor.id !== myId ? router.push({ pathname: '/creator-profile', params: { userId: videoAuthor.id } } as any) : router.push('/profile')} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 5 }}>
            <AvatarWithFrame size={24} uri={videoAuthor.avatar} name={videoAuthor.name} userId={videoAuthor.id} verified={videoAuthor.verified} />
            <Text numberOfLines={1} style={{ color:C.muted, fontSize: 12, fontWeight: '800' }}>{videoAuthor.name}</Text><VerifiedBadge role={videoAuthor.verified?'owner':null} height={16}/><LevelBadge level={0} compact role={videoAuthor.verified?'owner':null}/><OwnerBadge role={videoAuthor.verified?'owner':null} height={16}/><Text numberOfLines={1} style={{ color:C.muted, fontSize: 12, fontWeight: '800', flex: 1 }}>· {videoAuthor.title}</Text>
          </TouchableOpacity>}
        </View>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 5 }}><Ionicons name="close" size={25} color={C.white}/></TouchableOpacity>
      </View>
      {!postId ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 25 }}>
        <Ionicons name="chatbubble-ellipses-outline" size={38} color={C.purple}/>
        <Text style={{ color:C.white, fontWeight: '800', marginTop: 12, textAlign: 'center' }}>Nincs kiválasztott videó</Text>
        <Text style={{ color: C.muted, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>Nyiss meg egy közzétett videót, majd annak komment ikonjával lépj be a hozzászólásokhoz.</Text>
      </View> : <>
        {loading ? <ActivityIndicator color={C.purple} style={{ flex: 1 }}/> :
          <FlatList keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets data={[...items.filter(x=>!x.parent_id),...items.filter(x=>x.parent_id)].sort((a,b)=>{const root=(x:Comment)=>x.parent_id||x.id;const ra=items.find(x=>x.id===root(a));const rb=items.find(x=>x.id===root(b));return String(ra?.created_at||a.created_at).localeCompare(String(rb?.created_at||b.created_at))||String(a.created_at).localeCompare(String(b.created_at));})} keyExtractor={item => item.id} contentContainerStyle={{ padding: 16, flexGrow: 1 }} ListEmptyComponent={<Text style={{ color: C.muted, textAlign: 'center', marginTop: 32 }}>Még nincs hozzászólás. Légy te az első!</Text>} renderItem={({ item }) =>
            <TouchableOpacity onLongPress={()=>longPress(item)} style={{ paddingVertical: 11, paddingLeft:item.parent_id?42:0, borderBottomWidth: 1, borderColor: C.line, flexDirection:'row', gap:10 }}><AvatarWithFrame size={34} uri={item.avatar_url} name={item.author_name||"V"} userId={item.user_id}/><View style={{flex:1}}><View style={{flexDirection:'row',alignItems:'center',gap:6}}><Text style={{ color: C.cyan, fontWeight: '800', fontSize: 12 }}>{item.author_name||'VORQYNE-tag'}</Text><VerifiedBadge role={item.author_role} height={15}/><LevelBadge level={0} compact role={item.author_role}/><OwnerBadge role={item.author_role} height={15}/><View style={{flex:1}}/><TouchableOpacity onPress={()=>longPress(item)} hitSlop={10} style={{padding:3}}><Ionicons name="ellipsis-horizontal" size={19} color={C.muted}/></TouchableOpacity></View><Text style={{ color:C.white, marginTop: 4, lineHeight: 20 }}>{item.body}</Text><View style={{flexDirection:'row',alignItems:'center',gap:20,marginTop:7}}><TouchableOpacity onPress={()=>toggleLike(item)} hitSlop={8} style={{flexDirection:'row',alignItems:'center',gap:5}}><Ionicons name={myLikes.includes(item.id)?'heart':'heart-outline'} size={17} color={myLikes.includes(item.id)?'#FB7185':C.muted}/><Text style={{ color:C.muted, fontSize: 12, fontWeight: '700' }}>{likeCounts[item.id]||0}</Text></TouchableOpacity><TouchableOpacity onPress={()=>startReply(item)} hitSlop={8}><Text style={{ color:C.muted, fontSize: 12, fontWeight: '700' }}>Válasz</Text></TouchableOpacity></View></View></TouchableOpacity>} />}
        {!!editingId&&<View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingTop:10}}><Text style={{color:C.cyan,fontWeight:'700'}}>Hozzászólás szerkesztése</Text><View style={{flex:1}}/><TouchableOpacity onPress={()=>{setEditingId(null);setBody('');}}><Ionicons name="close-circle" size={20} color={C.muted}/></TouchableOpacity></View>}
        {!!replyTo&&<View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingTop:10}}><Text style={{color:C.cyan}}>Válasz: {replyTo.author_name||'VORQYNE-tag'}</Text><View style={{marginLeft:6,flex:1,flexDirection:'row',alignItems:'center',gap:5}}><VerifiedBadge role={replyTo.author_role} height={15}/><LevelBadge level={0} compact role={replyTo.author_role}/><OwnerBadge role={replyTo.author_role} height={15}/></View><TouchableOpacity onPress={()=>setReplyTo(null)}><Ionicons name="close-circle" size={20} color={C.muted}/></TouchableOpacity></View>}
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, paddingBottom: Math.max(12, insets.bottom + 8), borderTopWidth: 1, borderColor: C.line, gap: 8 }}>
          <TextInput value={body} onChangeText={setBody} placeholder={editingId?'Hozzászólás szerkesztése...':'Írj hozzászólást...'} placeholderTextColor={C.muted} multiline style={{ flex: 1, color:C.white, backgroundColor: C.input, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 90 }}/>
          <TouchableOpacity onPress={send} disabled={sending || !body.trim()} style={{ padding: 10 }}><Ionicons name="send" size={22} color={body.trim() ? C.purple : C.muted}/></TouchableOpacity>
        </View>
      </>}
    </View>
    {!!reportOther&&<KeyboardAvoidingView behavior="padding" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#000000B8',alignItems:'center',justifyContent:'center',padding:24}}><View style={{width:'100%',maxWidth:380,backgroundColor:C.bg,borderRadius:24,padding:20,borderWidth:1,borderColor:'#C9A24B66'}}><Text style={{color:C.white,fontSize:19,fontWeight:'900'}}>Jelentés · Egyéb</Text><Text style={{color:C.muted,marginTop:8}}>Írd le saját szavaiddal, mi a probléma.</Text><TextInput value={reportText} onChangeText={setReportText} multiline maxLength={1000} placeholder="Indoklás" placeholderTextColor={C.muted} style={{color:C.white,backgroundColor:C.input,borderRadius:16,padding:14,minHeight:110,marginTop:14,textAlignVertical:'top'}}/><TouchableOpacity disabled={!reportText.trim()} onPress={()=>{const item=reportOther;setReportOther(null);void submitReport(item,'Egyéb',reportText);}} style={{backgroundColor:reportText.trim()?'#23272F':'#344A5E',borderRadius:16,padding:14,alignItems:'center',marginTop:14}}><Text style={{color:'white',fontWeight:'900'}}>Jelentés elküldése</Text></TouchableOpacity><TouchableOpacity onPress={()=>setReportOther(null)} style={{alignItems:'center',padding:12}}><Text style={{color:C.muted,fontWeight:'800'}}>Mégsem</Text></TouchableOpacity></View></KeyboardAvoidingView>}
    {!!menu&&<VorqyneDialog visible title={menu.title} message={menu.message} options={menu.options} onClose={()=>setMenu(null)}/>}
  </View>;
}