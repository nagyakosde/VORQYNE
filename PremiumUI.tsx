import React from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView, ViewStyle } from 'react-native';
import { KeyboardSafeView } from '@/components/KeyboardSafeView';
import { PullRefreshScrollView } from '@/components/PullRefresh';
import { LinearGradient } from 'expo-linear-gradient';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C, G } from '@/lib/theme';
import { AuroraBackdrop } from '@/components/AuroraBackdrop';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TOKENS, scrollBottomPadding } from '@/lib/tokens';

export function GlowButton({title,onPress,icon,secondary=false,disabled=false}:{title:string,onPress:()=>void,icon?:any,secondary?:boolean,disabled?:boolean}) {
  return <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={.82} accessibilityRole="button" accessibilityState={{disabled}} style={{marginTop:12,opacity:disabled ? 0.48 : 1,shadowColor:secondary?'#F59E0B':'#F59E0B',shadowOpacity:secondary ? 0.16 : 0.34,shadowRadius:secondary ? 10 : 18,shadowOffset:{width:0,height:6},elevation:secondary ? 3 : 7}}>
    <LinearGradient colors={secondary?['rgba(13,19,38,0.72)','rgba(13,17,38,0.9)']:['#F59E0B','#F59E0B','#F59E0B']} start={{x:0,y:0}} end={{x:1,y:1}} style={{minHeight:48,borderRadius:12,alignItems:'center',justifyContent:'center',flexDirection:'row',borderWidth:1,borderColor:secondary?'rgba(157,77,221,0.55)':'rgba(226,232,240,0.14)',paddingHorizontal:18,overflow:'hidden'}}>
      <View pointerEvents="none" style={{position:'absolute',top:0,left:18,right:18,height:1,backgroundColor:'#F2DCA8'}}/><View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:'58%',width:34,backgroundColor:'rgba(255,255,255,0.10)',transform:[{skewX:'-18deg'}]}}/>
      {icon&&<Ionicons name={icon} size={19} color={C.white} style={{marginRight:9}}/>}
      <Text style={{color:C.white,fontSize:14,fontWeight:'800',letterSpacing:0.2}}>{title}</Text>
    </LinearGradient>
  </TouchableOpacity>;
}
// Gemini UI Button Kit: arany jóváhagyás, sötétvörös elvetés,
// cián-lila gradienskeretes gyorsparancs-chip és arany kapcsoló.
export function GeminiDecisionButtons({approveLabel='Jóváhagyás',rejectLabel='Elvetés',onApprove,onReject,disabled=false}:{approveLabel?:string,rejectLabel?:string,onApprove:()=>void,onReject:()=>void,disabled?:boolean}) {
  return <View style={{flexDirection:'row',gap:10,marginTop:12,opacity:disabled?0.48:1}}>
    <TouchableOpacity disabled={disabled} onPress={onApprove} activeOpacity={.82} accessibilityRole="button" style={{flex:1,borderRadius:14,overflow:'hidden',shadowColor:'#F59E0B',shadowOpacity:.38,shadowRadius:16,shadowOffset:{width:0,height:5},elevation:7}}>
      <LinearGradient colors={['#22D3EE','#9D4EDD','#EC4899']} start={{x:0,y:0}} end={{x:1,y:1}} style={{minHeight:52,alignItems:'center',justifyContent:'center',paddingHorizontal:12,borderWidth:1,borderColor:'#F59E0B'}}>
        <Text style={{color:'#FFFFFF',fontSize:15,fontWeight:'900'}}>{approveLabel}</Text>
      </LinearGradient>
    </TouchableOpacity>
    <TouchableOpacity disabled={disabled} onPress={onReject} activeOpacity={.82} accessibilityRole="button" style={{flex:1,minHeight:52,borderRadius:14,alignItems:'center',justifyContent:'center',paddingHorizontal:12,backgroundColor:'rgba(74,18,24,0.88)',borderWidth:1,borderColor:'rgba(231,76,60,0.72)'}}>
      <Text style={{color:'#FF6B5E',fontSize:15,fontWeight:'900'}}>{rejectLabel}</Text>
    </TouchableOpacity>
  </View>;
}
export function GeminiQuickChip({label,icon,iconColor='#22D3EE',onPress,disabled=false}:{label:string,icon?:any,iconColor?:string,onPress?:()=>void,disabled?:boolean}) {
  return <TouchableOpacity disabled={disabled} onPress={onPress} activeOpacity={.82} accessibilityRole="button" style={{borderRadius:999,flexShrink:0,opacity:disabled?0.48:1,shadowColor:'#9D4EDD',shadowOpacity:.32,shadowRadius:12,elevation:5}}>
    <LinearGradient colors={['#22D3EE','#9D4EDD','#EC4899']} start={{x:0,y:0}} end={{x:1,y:0}} style={{borderRadius:999,padding:1.2}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:15,paddingVertical:9,borderRadius:999,backgroundColor:'rgba(15,23,42,0.94)'}}>
        {icon&&<Ionicons name={icon} size={16} color={iconColor}/>}
        <Text numberOfLines={1} style={{color:C.white,fontSize:13,fontWeight:'800'}}>{label}</Text>
      </View>
    </LinearGradient>
  </TouchableOpacity>;
}
export function GeminiSwitch({value,onValueChange,disabled=false}:{value:boolean,onValueChange:(v:boolean)=>void,disabled?:boolean}) {
  return <TouchableOpacity disabled={disabled} onPress={()=>onValueChange(!value)} activeOpacity={.82} accessibilityRole="switch" accessibilityState={{checked:value,disabled}} style={{minWidth:132,height:42,borderRadius:999,padding:4,flexDirection:'row',alignItems:'center',justifyContent:value?'space-between':'flex-start',backgroundColor:value?'rgba(245,158,11,0.18)':'rgba(15,23,42,0.88)',borderWidth:1,borderColor:value?'#F59E0B':'rgba(255,255,255,0.18)',opacity:disabled?0.48:1,shadowColor:value?'#F59E0B':'transparent',shadowOpacity:value?.35:0,shadowRadius:12}}>
    {value?<Text style={{color:'#F59E0B',fontSize:11,fontWeight:'900',letterSpacing:.7,marginLeft:12}}>BEKAPCSOLVA</Text>:null}
    <LinearGradient colors={value?['#F59E0B','#F59E0B','#F59E0B']:['#475569','#334155']} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:32,height:32,borderRadius:16}}/>
    {!value?<Text style={{color:C.muted,fontSize:11,fontWeight:'900',letterSpacing:.7,marginLeft:10}}>KIKAPCSOLVA</Text>:null}
  </TouchableOpacity>;
}
export function GlassCard({children,style}:{children:React.ReactNode,style?:ViewStyle}) {
  return <LinearGradient colors={TOKENS.gradients.neon as any} start={{x:0,y:0}} end={{x:1,y:1}} style={[{borderRadius:18,padding:1,marginBottom:12,shadowColor:TOKENS.colors.accentCyan,shadowOpacity:TOKENS.glow.shadowOpacity,shadowRadius:TOKENS.glow.shadowRadius,shadowOffset:{width:0,height:7},elevation:TOKENS.glow.elevation},style]}>
    <View style={{borderRadius:17,overflow:'hidden',backgroundColor:TOKENS.colors.surface,padding:16}}>
      <BlurView pointerEvents="none" tint="dark" intensity={14} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/>
      {children}
    </View>
  </LinearGradient>;
}
export function AccordionCard({title,detail,open,onToggle,children}:{title:string,detail?:string,open:boolean,onToggle:()=>void,children?:React.ReactNode}) {
  return <View style={{marginBottom:10}}>
    <TouchableOpacity onPress={onToggle} activeOpacity={.85} accessibilityRole="button" accessibilityState={{expanded:open}} style={{padding:14,borderRadius:16,backgroundColor:open?TOKENS.colors.card:TOKENS.colors.surface,borderWidth:1,borderColor:open?TOKENS.colors.borderActive:TOKENS.colors.border}}>
      <Text style={{color:C.white,fontWeight:'800'}}>{title} {open?'▲':'▼'}</Text>
    </TouchableOpacity>
    {!!detail&&<Text style={{color:C.muted,marginTop:6,marginBottom:4}}>{detail}</Text>}
    {open?children:null}
  </View>;
}
export function H({title,sub,eyebrow='V O R Q Y N E  /  COMMUNITY'}:{title:string,sub?:string,eyebrow?:string}) {
  return <View style={{marginBottom:20,marginTop:8}}>
    <Text style={{color:'#EC4899',fontSize:9,fontWeight:'900',letterSpacing:2.6,marginBottom:8}}>{eyebrow}</Text>
    <Text style={{color:C.white,fontSize:32,fontWeight:'900',letterSpacing:-1.1}}>{title}</Text>
    {!!sub&&<Text style={{color:C.muted,fontSize:13,marginTop:7,lineHeight:20}}>{sub}</Text>}
  </View>;
}
export function Field({placeholder,secure=false,value,onChangeText,keyboardType}:{placeholder:string,secure?:boolean,value?:string,onChangeText?:(v:string)=>void,keyboardType?:any}) {
  return <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted} secureTextEntry={secure} keyboardType={keyboardType} autoCapitalize="none" style={{height:55,borderRadius:17,borderWidth:1,borderColor:C.line,backgroundColor:C.input,paddingHorizontal:17,color:C.white,marginBottom:12,fontSize:14}}/>;
}
export function Chip({label,active=false,onPress}:{label:string,active?:boolean,onPress?:()=>void}) {
  return <View style={{marginRight:8,marginBottom:8,opacity:active?1:0.82}}><GeminiQuickChip label={label} onPress={onPress} iconColor={active?'#F59E0B':'#22D3EE'}/></View>;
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
  const insets = useSafeAreaInsets();
  return <View style={{flex:1,backgroundColor:C.bg}}>
    <LinearGradient pointerEvents="none" colors={[C.panel2,C.bg,C.bg2]} start={{x:0,y:0}} end={{x:1,y:1}} style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/><AuroraBackdrop />
        <KeyboardSafeView><PullRefreshScrollView style={{flex:1}} contentContainerStyle={{paddingHorizontal:16,paddingTop:insets.top+8,paddingBottom:scrollBottomPadding(insets.bottom)}} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</PullRefreshScrollView></KeyboardSafeView>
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
