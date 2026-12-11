import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '@/lib/theme';

const items = [
  { path: '/home', label: 'Kezdőlap', icon: 'home-outline', active: 'home' },
  { path: '/explore', label: 'Felfedezés', icon: 'compass-outline', active: 'compass' },
  { path: '/create', label: 'Létrehozás', icon: 'add', active: 'create' },
  { path: '/live', label: 'LIVE', icon: 'radio-outline', active: 'live' },
  { path: '/profile', label: 'Profil', icon: 'person-outline', active: 'profile' },
] as const;

export function PrimaryNav() {
  const pathname = usePathname();
  return <View style={{ position: 'absolute', left: 13, right: 13, bottom: Platform.OS === 'ios' ? 8 : 10, height: 68, zIndex: 30 }}>
    <LinearGradient colors={['#17152BEF', '#090D19F5']} start={{x:0,y:0}} end={{x:1,y:1}} style={{ flex:1, borderRadius:23, borderWidth:1, borderColor:'#8B5CF688', flexDirection:'row', alignItems:'center', justifyContent:'space-around', paddingHorizontal:5, shadowColor:'#8B5CF6', shadowOpacity:.24, shadowRadius:18, shadowOffset:{width:0,height:6}, elevation:12 }}>
      {items.map(item => {
        const selected = pathname === item.path || (item.path === '/home' && pathname === '/');
        const center = item.active === 'create';
        return <TouchableOpacity key={item.path} onPress={() => router.replace(item.path as any)} activeOpacity={.82} accessibilityRole="button" accessibilityState={{selected}} style={{ minWidth:center?58:54, height:58, alignItems:'center', justifyContent:'center', borderRadius:18 }}>
          {center
            ? <LinearGradient colors={['#65E9F7','#8D5BFF','#B64CFF']} style={{ width:47,height:47,borderRadius:17,alignItems:'center',justifyContent:'center',marginTop:-15,borderWidth:2,borderColor:'#E8D9FF',shadowColor:'#A855F7',shadowOpacity:.5,shadowRadius:15,elevation:9 }}><Ionicons name="add" size={31} color="#FFFFFF"/></LinearGradient>
            : <Ionicons name={selected ? (item.active === 'home' ? 'home' : item.active === 'compass' ? 'compass' : item.active === 'live' ? 'radio' : 'person') : item.icon as any} size={22} color={selected ? C.purple : '#A8A2BA'}/>}
          <Text style={{ color:selected?C.white:'#A8A2BA',fontSize:9,fontWeight:selected?'900':'700',marginTop:center?0:4 }}>{item.label}</Text>
          {selected && !center && <View style={{position:'absolute',bottom:0,width:16,height:2,borderRadius:2,backgroundColor:C.cyan}}/>}
        </TouchableOpacity>;
      })}
    </LinearGradient>
  </View>;
}
