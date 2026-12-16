'use client';
import {useCallback,useEffect,useState} from 'react';

type Reward=1|2|3|4|5;
export type LoyaltyState={points:number;redeemed:Reward[]};
const initial=():LoyaltyState=>({points:200,redeemed:[]});
const keyFor=(id:string)=>`goshorty-local-loyalty-v1:${id.toLowerCase()}`;
function parse(raw:string|null):LoyaltyState{
 if(!raw)return initial();
 try{const value=JSON.parse(raw);if(!Number.isSafeInteger(value.points)||value.points<0||value.points>200||!Array.isArray(value.redeemed))return initial();const unique=[...new Set(value.redeemed)] as unknown[];if(unique.some(v=>!Number.isInteger(v)||Number(v)<1||Number(v)>5)||value.points!==200-unique.reduce<number>((n,v)=>n+Number(v)*100,0))return initial();return {points:value.points,redeemed:unique as Reward[]}}catch{return initial()}
}
export function useLocalLoyalty(id?:string){
 const [state,setState]=useState<{id:string;value:LoyaltyState}|null>(null),[storageError,setStorageError]=useState(false);
 useEffect(()=>{
  if(!id||!/^[a-f0-9]{24}$/i.test(id))return;
  const key=keyFor(id);const update=()=>{try{setState({id,value:parse(localStorage.getItem(key))});setStorageError(false)}catch{setState({id,value:initial()});setStorageError(true)}};
  update();const onStorage=(event:StorageEvent)=>{if(event.key===key||event.key===null)update()};window.addEventListener('storage',onStorage);return()=>window.removeEventListener('storage',onStorage);
 },[id]);
 const redeem=useCallback((reward:Reward)=>{
  if(!id||!/^[a-f0-9]{24}$/i.test(id))return false;
  try{const key=keyFor(id),previous=parse(localStorage.getItem(key)),cost=reward*100;if(previous.redeemed.includes(reward)||previous.points<cost){setState({id,value:previous});return false}const next={points:previous.points-cost,redeemed:[...previous.redeemed,reward]};localStorage.setItem(key,JSON.stringify(next));setState({id,value:next});setStorageError(false);return true}catch{setStorageError(true);return false}
 },[id]);
 return {loyalty:state&&state.id===id?state.value:null,storageError,redeem};
}
