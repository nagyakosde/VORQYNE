import React, { useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, Alert } from 'react-native';
import { router } from 'expo-router';
import { PremiumIonicon as Ionicons } from '@/components/PremiumIcons';
import { C } from '@/lib/theme';
import { Screen, H, GlassCard, Field, GlowButton, Chip } from '@/components/PremiumUI';
import { PrimaryNav } from '@/components/PrimaryNav';

const currencies = ['EUR','HUF','USD','GBP','CHF','PLN','RON'] as const;
export default function Payouts(){
  const [currency,setCurrency]=useState<string>('EUR');
  const [amount,setAmount]=useState('');
  const [name,setName]=useState('');
  const [iban,setIban]=useState('');
  const submit=()=>{
    if(!amount||Number(amount)<=0) return Alert.alert('Egyenleg kiutalása','Add meg a kiutalni kívánt COIN mennyiséget.');
    if(!name.trim()||iban.replace(/\s/g,'').length<15) return Alert.alert('Egyenleg kiutalása','Add meg a számlatulajdonos nevét és az IBAN számlaszámot.');
    Alert.alert('Kiutalási kérelem','A kérelem rögzítéséhez a kifizetési szolgáltató és az azonosítás aktiválása szükséges. A megadott adatok nem kerültek elküldésre.');
  };
  return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Screen>
    <View style={{flexDirection:'row',alignItems:'center',gap:7,marginTop:8}}><Ionicons name="chevron-back" size={22} color="white"/><Text onPress={()=>router.canGoBack()?router.back():router.replace('/wallet')} style={{color:C.white,fontWeight:'800'}}>Vissza</Text></View>
    <H title="Egyenleg kiutalása" sub="A COIN-egyenlegedet a bankszámlád devizanemében utalhatod ki." />
    <GlassCard>
      <Text style={{color:C.white,fontWeight:'900',marginBottom:10}}>Devizanem</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap'}}>{currencies.map(c=><Chip key={c} label={c} active={currency===c} onPress={()=>setCurrency(c)}/>)}</View>
      <Field placeholder="Kiutalni kívánt COIN mennyiség" value={amount} onChangeText={setAmount} keyboardType="numeric"/>
      <Field placeholder="Számlatulajdonos neve" value={name} onChangeText={setName}/>
      <Field placeholder="IBAN számlaszám" value={iban} onChangeText={v=>setIban(v.toUpperCase())}/>
      <Text style={{color:C.muted,fontSize:11,lineHeight:17}}>A kiutalás előtt személyazonosság-ellenőrzés és a kifizetési szolgáltató jóváhagyása szükséges. Az átváltási árfolyamot és díjat a kérelem véglegesítése előtt mutatjuk.</Text>
      <GlowButton title="KIUTALÁS KÉRELMEZÉSE" icon="cash-outline" onPress={submit}/>
    </GlassCard>
  </Screen><PrimaryNav/></SafeAreaView>;
}
