import React from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C, G } from "@/lib/theme";

export function GlowButton({title,onPress,secondary=false}:{title:string,onPress:()=>void,secondary?:boolean}) {
 return <TouchableOpacity onPress={onPress} activeOpacity={0.84} accessibilityRole="button" style={{marginTop:12,shadowColor:secondary?"#F59E0B":"#F59E0B",shadowOpacity:secondary?0.16:0.34,shadowRadius:16,shadowOffset:{width:0,height:6},elevation:6}}>
  <LinearGradient colors={secondary?['rgba(13,19,38,0.72)','rgba(13,17,38,0.9)']:['#F59E0B','#F59E0B','#F59E0B']} start={{x:0,y:0}} end={{x:1,y:1}} style={s.button}>
   <View pointerEvents="none" style={{position:"absolute",top:0,left:18,right:18,height:1,backgroundColor:"#FFFFFF88"}}/>
   <Text style={s.buttonText}>{title}</Text>
  </LinearGradient>
 </TouchableOpacity>;
}
export function Panel({children,style}:{children:React.ReactNode,style?:ViewStyle}) {
 return <View style={[s.panel,{backgroundColor:C.glass,borderColor:C.line},style]}><View pointerEvents="none" style={{position:"absolute",top:0,left:18,right:18,height:1,backgroundColor:"#F2DCA866"}}/>{children}</View>;
}
export function Heading({title,sub}:{title:string,sub?:string}) {
 return <View style={{marginBottom:20,marginTop:8}}><Text style={s.eyebrow}>V O R Q Y N E  /  COMMUNITY</Text><Text style={[s.heading,{color:C.white}]}>{title}</Text>{!!sub&&<Text style={[s.sub,{color:C.muted}]}>{sub}</Text>}</View>;
}
export function Field({placeholder,value,onChangeText,secureTextEntry=false}:{placeholder:string,value:string,onChangeText:(v:string)=>void,secureTextEntry?:boolean}) {
 return <TextInput placeholder={placeholder} placeholderTextColor={C.muted} value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} autoCapitalize="none" style={[s.field,{backgroundColor:C.input,borderColor:C.line,color:C.white}]}/>;
}
export function Pill({label,active=false,onPress}:{label:string,active?:boolean,onPress?:()=>void}) {
 return <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityState={{selected:active}} style={[s.pill,{backgroundColor:C.panel,borderColor:C.line},active&&{backgroundColor:"#0D1326",borderColor:"#F59E0B"}]}><Text style={{color:active?"#FFFFFF":C.muted,fontWeight:"800",fontSize:11}}>{label}</Text></TouchableOpacity>;
}
export const s=StyleSheet.create({
 panel:{backgroundColor:C.glass,borderWidth:1,borderColor:"rgba(157,77,221,0.55)",borderRadius:24,padding:17,marginBottom:14,overflow:"hidden",shadowColor:"#F59E0B",shadowOpacity:0.14,shadowRadius:18,shadowOffset:{width:0,height:7},elevation:4},
 eyebrow:{fontSize:9,fontWeight:"900",color:"#F59E0B",letterSpacing:2.6,marginBottom:8},
 heading:{fontSize:29,fontWeight:"900",color:C.white,letterSpacing:-.9},
 sub:{fontSize:13,color:C.muted,marginTop:7,lineHeight:20},
 button:{minHeight:55,borderRadius:18,alignItems:"center",justifyContent:"center",paddingHorizontal:18,borderWidth:1,borderColor:"#F59E0B",overflow:"hidden"},
 buttonText:{color:C.white,fontSize:12,fontWeight:"900",letterSpacing:1.05},
 field:{height:55,borderRadius:17,borderWidth:1,borderColor:"rgba(157,77,221,0.55)",backgroundColor:C.input,paddingHorizontal:17,color:C.white,marginBottom:12,fontSize:14},
 pill:{paddingHorizontal:16,paddingVertical:10,borderRadius:30,borderWidth:1,borderColor:"rgba(157,77,221,0.55)",backgroundColor:C.panel,marginRight:8,marginBottom:8}
});
