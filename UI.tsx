import React from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { C } from "@/lib/theme";
export function GlowButton({title,onPress,secondary=false}:{title:string,onPress:()=>void,secondary?:boolean}) {
 return <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={{marginTop:10}}>
  <LinearGradient colors={secondary?["#282039","#1A1428"]:["#A65CFF","#6334C8"]} start={{x:0,y:0}} end={{x:1,y:1}} style={s.button}>
   <Text style={s.buttonText}>{title}</Text>
  </LinearGradient>
 </TouchableOpacity>;
}
export function Panel({children,style}:{children:React.ReactNode,style?:ViewStyle}) {
 return <View style={[s.panel,style]}>{children}</View>;
}
export function Heading({title,sub}:{title:string,sub?:string}) {
 return <View style={{marginBottom:18}}><Text style={s.heading}>{title}</Text>{!!sub&&<Text style={s.sub}>{sub}</Text>}</View>;
}
export function Field({placeholder,value,onChangeText,secureTextEntry=false}:{placeholder:string,value:string,onChangeText:(v:string)=>void,secureTextEntry?:boolean}) {
 return <TextInput placeholder={placeholder} placeholderTextColor={C.muted} value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} autoCapitalize="none" style={s.field}/>;
}
export function Pill({label,active=false,onPress}:{label:string,active?:boolean,onPress?:()=>void}) {
 return <TouchableOpacity onPress={onPress} style={[s.pill,active&&{backgroundColor:"#4D2B78",borderColor:C.purple}]}><Text style={{color:active?C.white:C.muted,fontWeight:"700"}}>{label}</Text></TouchableOpacity>;
}
export const s=StyleSheet.create({
 panel:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:22,padding:16,marginBottom:14},
 heading:{fontSize:26,fontWeight:"900",color:C.white,letterSpacing:-.6},
 sub:{fontSize:13,color:C.muted,marginTop:5,lineHeight:19},
 button:{height:54,borderRadius:17,alignItems:"center",justifyContent:"center",paddingHorizontal:18},
 buttonText:{color:"white",fontSize:15,fontWeight:"900",letterSpacing:.4},
 field:{height:54,borderRadius:15,borderWidth:1,borderColor:C.line,backgroundColor:"#100B1B",paddingHorizontal:16,color:C.white,marginBottom:12,fontSize:15},
 pill:{paddingHorizontal:15,paddingVertical:10,borderRadius:30,borderWidth:1,borderColor:C.line,backgroundColor:C.panel,marginRight:8}
});
