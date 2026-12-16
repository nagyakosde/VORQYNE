import React from 'react';
import {Modal,View,Text,TouchableOpacity,Pressable,ScrollView} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Ionicons} from '@expo/vector-icons';
export type ShareAction={label:string;icon:string;color:string;onPress:()=>void};
export default function ShareSheet({visible,onClose,actions}:{visible:boolean;onClose:()=>void;actions:ShareAction[]}){
 return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
  <Pressable onPress={onClose} style={{flex:1,backgroundColor:'#00000099',justifyContent:'flex-end'}}>
   <Pressable onPress={()=>{}} style={{borderTopLeftRadius:28,borderTopRightRadius:28,overflow:'hidden',borderWidth:1,borderColor:'#A855F766'}}>
    <LinearGradient colors={['#1B0F33','#0B0718','#071B3D']} start={{x:0,y:0}} end={{x:1,y:1}} style={{padding:20,paddingBottom:34}}>
     <View style={{alignSelf:'center',width:42,height:4,borderRadius:4,backgroundColor:'#667085',marginBottom:14}}/>
     <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <Text style={{color:'#FF7AD9',fontSize:9,fontWeight:'900',letterSpacing:3}}>VORQYNE</Text>
      <Text style={{color:'white',fontSize:18,fontWeight:'900'}}>Küldés ide:</Text>
      <TouchableOpacity onPress={onClose} style={{padding:4}}><Ionicons name="close" size={24} color="white"/></TouchableOpacity>
     </View>
     <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:18,paddingVertical:20}}>
      {actions.map(a=><TouchableOpacity key={a.label} onPress={()=>{onClose();a.onPress();}} style={{alignItems:'center',width:76}}>
       <View style={{width:60,height:60,borderRadius:30,backgroundColor:a.color,alignItems:'center',justifyContent:'center',shadowColor:a.color,shadowOpacity:0.55,shadowRadius:12,elevation:6}}>
        <Ionicons name={a.icon as any} size={27} color="white"/>
       </View>
       <Text numberOfLines={2} style={{color:'white',fontSize:11,fontWeight:'800',textAlign:'center',marginTop:8}}>{a.label}</Text>
      </TouchableOpacity>)}
     </ScrollView>
    </LinearGradient>
   </Pressable>
  </Pressable>
 </Modal>;
}
