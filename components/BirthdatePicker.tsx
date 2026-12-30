import React,{useEffect,useMemo,useRef,useState} from 'react';
import {FlatList,Text,View} from 'react-native';
import {C} from '@/lib/theme';
import {setNestedScrollTouchActive} from '@/components/PullRefresh';
const ITEM=38;
function daysInMonth(y:number,m:number){return new Date(y,m,0).getDate();}
function Column({label,values,value,onChange,format}:any){
 const ref=useRef<FlatList>(null);
 useEffect(()=>{const i=values.indexOf(value);if(i>=0)ref.current?.scrollToOffset({offset:i*ITEM,animated:false});},[]);
 return <View style={{flex:1}}><Text style={{color:C.muted,fontSize:11,fontWeight:'900',textAlign:'center',marginBottom:6}}>{label}</Text>
 <View style={{height:ITEM*3,borderRadius:16,borderWidth:1,borderColor:'#456B8C',backgroundColor:C.input,overflow:'hidden'}}>
 <View pointerEvents="none" style={{position:'absolute',top:ITEM,left:6,right:6,height:ITEM,borderRadius:12,backgroundColor:'#C9A24B33',borderWidth:1,borderColor:'#C9A24B'}}/>
 <FlatList ref={ref} nestedScrollEnabled={true} data={values} keyExtractor={(v:any)=>String(v)} showsVerticalScrollIndicator={false} snapToInterval={ITEM} decelerationRate="fast"
  contentContainerStyle={{paddingVertical:ITEM}} getItemLayout={(_:any,i:number)=>({length:ITEM,offset:ITEM*i,index:i})}
  onMomentumScrollEnd={(e:any)=>{const i=Math.max(0,Math.min(values.length-1,Math.round(e.nativeEvent.contentOffset.y/ITEM)));onChange(values[i]);}}
  onScrollEndDrag={(e:any)=>{const i=Math.max(0,Math.min(values.length-1,Math.round(e.nativeEvent.contentOffset.y/ITEM)));onChange(values[i]);}}
  renderItem={({item}:any)=><View style={{height:ITEM,alignItems:'center',justifyContent:'center'}}><Text style={{color:item===value?'white':C.muted,fontSize:item===value?16:13,fontWeight:item===value?'900':'600'}}>{format?format(item):item}</Text></View>}/>
 </View></View>;
}
export default function BirthdatePicker({value,onChange}: {value:string;onChange:(v:string)=>void}){
 const now=new Date();const parsed=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');
 const [year,setYear]=useState(parsed?+parsed[1]:now.getFullYear()-18);
 const [month,setMonth]=useState(parsed?+parsed[2]:1);
 const [day,setDay]=useState(parsed?+parsed[3]:1);
 const years=useMemo(()=>Array.from({length:121},(_,i)=>now.getFullYear()-i),[]);
 const months=useMemo(()=>Array.from({length:12},(_,i)=>i+1),[]);
 const days=useMemo(()=>Array.from({length:daysInMonth(year,month)},(_,i)=>i+1),[year,month]);
 useEffect(()=>{const d=Math.min(day,daysInMonth(year,month));if(d!==day)setDay(d);onChange(`${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`);},[year,month,day]);
 return <View style={{flexDirection:'row',gap:10}} onTouchStart={()=>setNestedScrollTouchActive(true)} onTouchEnd={()=>setNestedScrollTouchActive(false)} onTouchCancel={()=>setNestedScrollTouchActive(false)}><Column label="Év" values={years} value={year} onChange={setYear}/><Column label="Hónap" values={months} value={month} onChange={setMonth} format={(v:number)=>String(v).padStart(2,'0')}/><Column label="Nap" values={days} value={Math.min(day,days.length)} onChange={setDay} format={(v:number)=>String(v).padStart(2,'0')}/></View>;
}
