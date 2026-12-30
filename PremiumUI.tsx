import React from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, ViewStyle } from 'react-native';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C, G } from '@/lib/theme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';

export function GlowButton({title,onPress,icon,secondary=false,disabled=false}:{title:string,onPress:()=>void,icon?:any,secondary?:boolean,disabled?:boolean}) {
  return <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={.82} accessibilityRole="button" accessibilityState={{disabled}} style={{marginTop:12,opacity:disabled ? 0.48 : 1,shadowColor:secondary?'#F5C563':'#F5C563',shadowOpacity:secondary ? 0.16 : 0.34,shadowRadius:secondary ? 10 : 18,shadowOffset:{width:0,height:6},elevation:secondary ? 3 : 7}}>
    <LinearGradient colors={secondary?['rgba(20,24,48,0.72)','rgba(13,17,38,0.9)']:['#F5C563','#E8B34B','#C6932C']} start={{x:0,y:0}} end={{x:1,y:1}} style={{minHeight:55,borderRadius:18,alignItems:'center',justifyContent:'center',flexDirection:'row',borderWidth:1,borderColor:secondary?'rgba(157,78,221,0.55)':'#F5C563',paddingHorizontal:18,overflow:'hidden'}}>
      <View pointerEvents="none" style={{position:'absolute',top:0,left:18,right:18,height:1,backgroundColor:'#F2DCA8'}}/><View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:'58%',width:34,backgroundColor:'rgba(255,255,255,0.10)',transform:[{skewX:'-18deg'}]}}/>
      {icon&&<Ionicons name={icon} size={19} color={secondary?C.white:'#FFFFFF'} style={{marginRight:9}}/>}
      <Text style={{color:secondary?C.white:'#121212',fontSize:12,fontWeight:'900',letterSpacing:1.05}}>{title}</Text>
    </LinearGradient>
  </TouchableOpacity>;
}
export function GlassCard({children,style}:{children:React.ReactNode,style?:ViewStyle}) {
  return <View style={[{backgroundColor:C.glass,borderColor:C.line,borderWidth:1,borderRadius:28,padding:17,marginBottom:14,shadowColor:'#000000',shadowOpacity:.14,shadowRadius:18,shadowOffset:{width:0,height:7},elevation:4,overflow:'hidden'},style]}>
    <LinearGradient pointerEvents="none" colors={['#FFFFFF0B','#FFFFFF00']} style={{position:'absolute',top:0,left:0,right:0,height:92}}/>
    <View pointerEvents="none" style={{position:'absolute',top:0,left:18,right:18,height:1,backgroundColor:'rgba(0,229,255,0.55)'}}/>
    {children}
  </View>;
}
export function H({title,sub,eyebrow='V O R Q Y N E  /  COMMUNITY'}:{title:string,sub?:string,eyebrow?:string}) {
  return <View style={{marginBottom:20,marginTop:8}}>
    <Text style={{color:'#FF2E93',fontSize:9,fontWeight:'900',letterSpacing:2.6,marginBottom:8}}>{eyebrow}</Text>
    <Text style={{color:C.white,fontSize:32,fontWeight:'900',letterSpacing:-1.1}}>{title}</Text>
    {!!sub&&<Text style={{color:C.muted,fontSize:13,marginTop:7,lineHeight:20}}>{sub}</Text>}
  </View>;
}
export function Field({placeholder,secure=false,value,onChangeText,keyboardType}:{placeholder:string,secure?:boolean,value?:string,onChangeText?:(v:string)=>void,keyboardType?:any}) {
  return <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted} secureTextEntry={secure} keyboardType={keyboardType} autoCapitalize="none" style={{height:55,borderRadius:17,borderWidth:1,borderColor:C.line,backgroundColor:C.input,paddingHorizontal:17,color:C.white,marginBottom:12,fontSize:14}}/>;
}
export function Chip({label,active=false,onPress}:{label:string,active?:boolean,onPress?:()=>void}) {
  return <TouchableOpacity onPress={onPress} activeOpacity={.8} accessibilityRole="button" accessibilityState={{selected:active}} style={{paddingHorizontal:16,paddingVertical:10,borderRadius:30,borderWidth:1,borderColor:active?'#00E5FF':'rgba(157,78,221,0.55)',backgroundColor:active?'rgba(157,78,221,0.35)':'rgba(20,24,48,0.72)',marginRight:8,marginBottom:8,shadowColor:active?'#F5C563':'transparent',shadowOpacity:active ? 0.25 : 0,shadowRadius:10}}>
    <Text style={{color:active?'#FFFFFF':C.muted,fontWeight:'800',fontSize:11,letterSpacing:.2}}>{label}</Text>
  </TouchableOpacity>;
}
export function TopBar({title,back}:{title:string,back?:()=>void}) {
  return <View style={{height:60,flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:1,borderBottomColor:C.line,marginBottom:15}}>
    {back&&<TouchableOpacity onPress={back} accessibilityRole="button" style={{width:38,height:38,borderRadius:13,backgroundColor:C.panel2,borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center'}}><Ionicons name="chevron-back" color={C.white} size={22}/></TouchableOpacity>}
    <Text style={{fontSize:19,fontWeight:'900',color:C.white,letterSpacing:.15}}>{title}</Text>
  </View>;
}
export function IconTile({icon,label,accent=C.purple}:{icon:any,label:string,accent?:string}) {
  return <View style={{width:'31%',minHeight:92,backgroundColor:C.panel,borderWidth:1,borderColor:accent+'66',borderRadius:19,alignItems:'center',justifyContent:'center',padding:10,marginBottom:10,shadowColor:accent,shadowOpacity:.1,shadowRadius:10}}>
    <LinearGradient colors={[accent+'44',C.panel]} style={{width:45,height:45,borderRadius:15,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:accent+'88'}}><Ionicons name={icon} size={23} color={accent}/></LinearGradient>
    <Text style={{color:C.white,fontSize:10,fontWeight:'800',marginTop:8,textAlign:'center'}}>{label}</Text>
  </View>;
}
export function Stat({value,label}:{value:string,label:string}) {
  return <View style={{alignItems:'center',flex:1}}><Text style={{color:C.white,fontWeight:'900',fontSize:19}}>{value}</Text><Text style={{color:C.muted,fontSize:10,marginTop:4,letterSpacing:.3}}>{label}</Text></View>;
}
export function Screen({children}:{children:React.ReactNode}) {
  return <View style={{flex:1,backgroundColor:C.bg}}>
    <LinearGradient pointerEvents="none" colors={[C.panel2,C.bg,C.bg2]} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/><AuroraBackdrop />
    <View pointerEvents="none" style={{position:'absolute',top:-90,right:-70,width:230,height:230,borderRadius:115,borderWidth:1,borderColor:'#CA972155'}}/>
    <View pointerEvents="none" style={{position:'absolute',top:180,left:-120,width:240,height:240,borderRadius:120,borderWidth:1,borderColor:'#BFE0EE44'}}/>
    <KeyboardSafeView><PullRefreshScrollView style={{flex:1}} contentContainerStyle={{paddingHorizontal:18,paddingTop:7,paddingBottom:122}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</PullRefreshScrollView></KeyboardSafeView>
  </View>;
}
export function SectionTitle({title,action,onAction}:{title:string,action?:string,onAction?:()=>void}) {
  return <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:8,marginBottom:12}}>
    <Text style={{color:C.white,fontSize:16,fontWeight:'900',letterSpacing:-.2}}>{title}</Text>
    {!!action&&<TouchableOpacity onPress={onAction}><Text style={{color:C.cyan,fontSize:11,fontWeight:'800'}}>{action}</Text></TouchableOpacity>}
  </View>;
}
export function StatusLine({label,detail,icon='information-circle-outline',tone='info'}:{label:string,detail:string,icon?:any,tone?:'info'|'success'|'warning'}) {
  const color=tone==='success'?C.green:tone==='warning'?C.gold:C.cyan;
  return <View style={{flexDirection:'row',alignItems:'flex-start',gap:10,padding:13,borderRadius:16,backgroundColor:color+'12',borderWidth:1,borderColor:color+'55'}}>
    <Ionicons name={icon} size={18} color={color}/>
    <View style={{flex:1}}><Text style={{color:C.white,fontSize:12,fontWeight:'900'}}>{label}</Text><Text style={{color:C.muted,fontSize:11,lineHeight:17,marginTop:3}}>{detail}</Text></View>
  </View>;
}
