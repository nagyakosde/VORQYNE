import React from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { C, G } from '@/lib/theme';

export function GlowButton({title,onPress,icon,secondary=false}:{title:string,onPress:()=>void,icon?:any,secondary?:boolean}) {
  return <TouchableOpacity onPress={onPress} activeOpacity={.84} style={{marginTop:11,shadowColor:secondary?'#9B5CFF':'#A855F7',shadowOpacity:secondary?.12:.28,shadowRadius:16,shadowOffset:{width:0,height:5},elevation:secondary?2:6}}>
    <LinearGradient colors={secondary?['#211B35','#111626']:G.purple} start={{x:0,y:0}} end={{x:1,y:1}} style={{height:54,borderRadius:18,alignItems:'center',justifyContent:'center',flexDirection:'row',borderWidth:1,borderColor:secondary?'#65518A':'#D8B5FF'}}>
      {icon&&<Ionicons name={icon} size={19} color={C.white} style={{marginRight:9}}/>}
      <Text style={{color:C.white,fontSize:13,fontWeight:'900',letterSpacing:1}}>{title}</Text>
    </LinearGradient>
  </TouchableOpacity>;
}
export function GlassCard({children,style}:{children:React.ReactNode,style?:ViewStyle}) {
  return <View style={[{backgroundColor:'#111526E8',borderColor:'#6C4A9A',borderWidth:1,borderRadius:24,padding:17,marginBottom:13,shadowColor:'#8B5CF6',shadowOpacity:.12,shadowRadius:18,shadowOffset:{width:0,height:5},elevation:3,overflow:'hidden'},style]}>
    <View pointerEvents="none" style={{position:'absolute',top:0,left:18,right:18,height:1,backgroundColor:'#D8B4FE66'}}/>
    {children}
  </View>;
}
export function H({title,sub}:{title:string,sub?:string}) {
  return <View style={{marginBottom:19,marginTop:7}}>
    <Text style={{color:'#C78CFF',fontSize:9,fontWeight:'900',letterSpacing:2.5,marginBottom:6}}>V O R Q Y N E  /  COMMUNITY</Text>
    <Text style={{color:C.white,fontSize:27,fontWeight:'900',letterSpacing:-.8}}>{title}</Text>
    {!!sub&&<Text style={{color:C.muted,fontSize:13,marginTop:6,lineHeight:20}}>{sub}</Text>}
  </View>;
}
export function Field({placeholder,secure=false}:{placeholder:string,secure?:boolean}) {
  return <TextInput placeholder={placeholder} placeholderTextColor={C.muted} secureTextEntry={secure} autoCapitalize="none" style={{height:54,borderRadius:17,borderWidth:1,borderColor:'#51416F',backgroundColor:'#090D1B',paddingHorizontal:17,color:C.white,marginBottom:12,fontSize:14}}/>;
}
export function Chip({label,active=false,onPress}:{label:string,active?:boolean,onPress?:()=>void}) {
  return <TouchableOpacity onPress={onPress} activeOpacity={.8} style={{paddingHorizontal:15,paddingVertical:10,borderRadius:30,borderWidth:1,borderColor:active?'#C18BFF':'#39324F',backgroundColor:active?'#5B2A91':'#111526',marginRight:8,marginBottom:8,shadowColor:active?'#A855F7':'transparent',shadowOpacity:active?.25:0,shadowRadius:10}}>
    <Text style={{color:active?C.white:C.muted,fontWeight:'800',fontSize:11,letterSpacing:.2}}>{label}</Text>
  </TouchableOpacity>;
}
export function TopBar({title,back}:{title:string,back?:()=>void}) {
  return <View style={{height:60,flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:1,borderBottomColor:'#FFFFFF12',marginBottom:12}}>
    {back&&<TouchableOpacity onPress={back}><Ionicons name="chevron-back" color={C.white} size={25}/></TouchableOpacity>}
    <Text style={{fontSize:19,fontWeight:'900',color:C.white,letterSpacing:.2}}>{title}</Text>
  </View>;
}
export function IconTile({icon,label,accent=C.purple}:{icon:any,label:string,accent?:string}) {
  return <View style={{width:'31%',minHeight:88,backgroundColor:'#121629',borderWidth:1,borderColor:'#4D3D70',borderRadius:19,alignItems:'center',justifyContent:'center',padding:10,marginBottom:10}}>
    <LinearGradient colors={[accent+'33','#111526']} style={{width:43,height:43,borderRadius:15,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:accent+'66'}}><Ionicons name={icon} size={23} color={accent}/></LinearGradient>
    <Text style={{color:C.white,fontSize:10,fontWeight:'800',marginTop:8,textAlign:'center'}}>{label}</Text>
  </View>;
}
export function Stat({value,label}:{value:string,label:string}) {
  return <View style={{alignItems:'center',flex:1}}><Text style={{color:C.white,fontWeight:'900',fontSize:19}}>{value}</Text><Text style={{color:'#B8AECF',fontSize:10,marginTop:4,letterSpacing:.3}}>{label}</Text></View>;
}
export function Screen({children}:{children:React.ReactNode}) {
  return <ScrollView style={{flex:1,backgroundColor:C.bg}} contentContainerStyle={{paddingHorizontal:18,paddingTop:5,paddingBottom:40}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}
