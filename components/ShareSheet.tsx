import {C} from '@/lib/theme';
import React, { useEffect, useRef } from 'react';
import {Modal,View,Text,TouchableOpacity,Pressable,ScrollView,Image} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import {OwnerBadge} from './OwnerBadge';
import { VerifiedBadge } from './VerifiedBadge';
import { LevelBadge } from './LevelBadge';
export type ShareAction={label:string;icon:string;color:string;onPress:()=>void};
export type SharePerson={id:string;name:string;avatar?:string|null;role?:string|null;onPress:()=>void};
export default function ShareSheet({visible,onClose,actions,people}:{visible:boolean;onClose:()=>void;actions:ShareAction[];people?:SharePerson[]}){
 // Ákos hibajelzése (2026-12-31): a lap kinyitáskor jobbra elgörgetve állt,
 // az első opció a bal szélen levágva látszott. Két védelem:
 //  1) a vízszintes listák tartalom-tárolóján NINCS 'gap' (Androidon a gap
 //     mellett a ScrollView a tartalom szélességét rosszul méri, ettől
 //     csúszik el a kezdőpozíció) — a térközt az elemek jobb margója adja;
 //  2) kinyitáskor mindkét listát kifejezetten az elejére (x=0) állítjuk.
 const peopleScrollRef=useRef<ScrollView>(null);
 const actionsScrollRef=useRef<ScrollView>(null);
 useEffect(()=>{
  if(!visible)return;
  const t=setTimeout(()=>{
   peopleScrollRef.current?.scrollTo({x:0,y:0,animated:false});
   actionsScrollRef.current?.scrollTo({x:0,y:0,animated:false});
  },50);
  return ()=>clearTimeout(t);
 },[visible]);
 return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
  <Pressable onPress={onClose} style={{flex:1,backgroundColor:'#00000099',justifyContent:'flex-end'}}>
   <Pressable onPress={()=>{}} style={{borderTopLeftRadius:28,borderTopRightRadius:28,overflow:'hidden',borderWidth:1,borderColor:'#C9A24B66'}}>
    <LinearGradient colors={[C.panel2,C.bg,C.bg2]} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:20,paddingBottom:34}}>
     <View style={{alignSelf:'center',width:42,height:4,borderRadius:4,backgroundColor:'#667085',marginBottom:14}}/>
     <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <Text style={{color:'#F59E0B',fontSize:9,fontWeight:'900',letterSpacing:3}}>VORQYNE</Text>
      <Text style={{color:C.white,fontSize:18,fontWeight:'900'}}>Küldés ide:</Text>
      <TouchableOpacity onPress={onClose} style={{padding:4}}><Ionicons name="close" size={24} color={C.white}/></TouchableOpacity>
     </View>
     {!!people?.length&&<ScrollView ref={peopleScrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingTop:18,paddingRight:4}}>
      {people.map(person=><TouchableOpacity key={person.id} onPress={()=>{onClose();person.onPress();}} style={{alignItems:'center',width:64,marginRight:16}}>
       {person.avatar?<Image source={{uri:person.avatar}} style={{width:54,height:54,borderRadius:27,borderWidth:1.5,borderColor:'#C9A24B'}}/>:<View style={{width:54,height:54,borderRadius:27,backgroundColor:'#1E3448',alignItems:'center',justifyContent:'center',borderWidth:1.5,borderColor:'#C9A24B'}}><Text style={{color:'white',fontWeight:'900',fontSize:18}}>{person.name.slice(0,1).toUpperCase()}</Text></View>}
       <Text numberOfLines={1} style={{color:C.muted,fontSize:11,fontWeight:'700',marginTop:6}}>{person.name}</Text><View style={{marginTop:3,flexDirection:'row',alignItems:'center',gap:5}}><VerifiedBadge role={person.role} height={13}/><LevelBadge level={0} compact role={person.role}/><OwnerBadge role={person.role} height={13}/></View>
      </TouchableOpacity>)}
     </ScrollView>}
     <ScrollView ref={actionsScrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingVertical:20,paddingRight:4}}>
      {actions.map(a=><TouchableOpacity key={a.label} onPress={()=>{onClose();a.onPress();}} style={{alignItems:'center',width:76,marginRight:18}}>
       <View style={{width:60,height:60,borderRadius:30,backgroundColor:a.color,alignItems:'center',justifyContent:'center',shadowColor:a.color,shadowOpacity:0.55,shadowRadius:12,elevation:6}}>
        <Ionicons name={a.icon as any} size={27} color="white"/>
       </View>
       <Text numberOfLines={2} style={{color:C.white,fontSize:11,fontWeight:'800',textAlign:'center',marginTop:8}}>{a.label}</Text>
      </TouchableOpacity>)}
     </ScrollView>
    </LinearGradient>
   </Pressable>
  </Pressable>
 </Modal>;
}
