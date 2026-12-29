import {C} from '@/lib/theme';
import React from 'react';
import {Modal,View,Text,TouchableOpacity,Pressable} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
export type DialogOption={label:string;icon?:string;onPress:()=>void;destructive?:boolean};
export default function VorqyneDialog({visible,title,message,options,onClose}:{visible:boolean;title:string;message?:string;options:DialogOption[];onClose:()=>void}){
 return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
  <Pressable onPress={onClose} style={{flex:1,backgroundColor:'#000000B8',alignItems:'center',justifyContent:'center',padding:24}}>
   <Pressable onPress={()=>{}} style={{width:'100%',maxWidth:380,borderRadius:26,overflow:'hidden',borderWidth:1,borderColor:'#3879B266'}}>
    <LinearGradient colors={[C.panel2,C.panel,C.bg2]} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:22}}>
     <Text style={{color:'#CA9721',fontSize:9,fontWeight:'900',letterSpacing:3,marginBottom:8}}>VORQYNE</Text>
     <Text style={{color:C.white,fontSize:21,fontWeight:'900'}}>{title}</Text>
     {!!message&&<Text style={{color:C.muted,fontSize:14,lineHeight:20,marginTop:8}}>{message}</Text>}
     <View style={{marginTop:18,gap:10}}>
      {options.map(o=><TouchableOpacity key={o.label} onPress={()=>{onClose();o.onPress();}} style={{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:o.destructive?'#A57C1D33':'#FFFFFF12',borderWidth:1,borderColor:o.destructive?'#CA972166':'#3879B255',borderRadius:16,paddingHorizontal:16,paddingVertical:14}}>
       {!!o.icon&&<Ionicons name={o.icon as any} size={20} color={o.destructive?'#F1DCAB':'#3879B2'}/>}
       <Text style={{color:C.white,fontWeight:'900',fontSize:15}}>{o.label}</Text>
      </TouchableOpacity>)}
      <TouchableOpacity onPress={onClose} style={{alignItems:'center',paddingVertical:12}}>
       <Text style={{color:C.muted,fontWeight:'800'}}>Mégsem</Text>
      </TouchableOpacity>
     </View>
    </LinearGradient>
   </Pressable>
  </Pressable>
 </Modal>;
}
