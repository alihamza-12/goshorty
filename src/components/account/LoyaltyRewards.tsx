'use client';
import {useEffect,useRef,useState} from 'react';
import BackgroundArtwork from '@/components/BackgroundArtwork';
import LoadingOverlay from '@/components/LoadingOverlay';
import type {LoyaltyState} from './loyalty-storage';
import './loyalty.css';

type Reward=1|2|3|4|5;
function Star(){return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><defs><linearGradient id="loyalty-gradient"><stop stopColor="#61e8a1"/><stop offset=".55" stopColor="#438fff"/><stop offset="1" stopColor="#c645f4"/></linearGradient></defs><path d="m24 4 5.6 12.4 13.4 1.6-9.9 9.2 2.5 13L24 33.7l-11.6 6.5 2.5-13L5 18l13.4-1.6z" stroke="url(#loyalty-gradient)" strokeWidth="2.8" strokeLinejoin="round"/></svg>}
function Badge({type}:{type:'ticket'|'lock'}){return <span className="lr-reward-icon"><svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{type==='lock'?<><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>:<><path d="M3 8 18 3l2 5a2.5 2.5 0 0 0 1.5 4.5l1 3-15 5-1-3A2.5 2.5 0 0 0 5 13z"/><path d="M11 7.5l2 6" strokeDasharray="1 2"/></>}</svg></span>}
export default function LoyaltyRewards({state,onBack,onRedeem,storageError}:{state:LoyaltyState;onBack:()=>void;onRedeem:(reward:Reward)=>boolean;storageError:boolean}){
 const [selected,setSelected]=useState<Reward|null>(null),[working,setWorking]=useState(false),[notice,setNotice]=useState('');const timer=useRef<number|null>(null),ok=useRef<HTMLButtonElement>(null),lastFocus=useRef<HTMLElement|null>(null);
 useEffect(()=>()=>{if(timer.current!==null)window.clearTimeout(timer.current)},[]);
 useEffect(()=>{if(selected===null)return;lastFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;ok.current?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();setSelected(null)}if(event.key==='Tab'){const modal=document.querySelector<HTMLElement>('.lr-dialog');const buttons=modal?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');if(buttons?.length){event.preventDefault();const current=Array.from(buttons).indexOf(document.activeElement as HTMLButtonElement);buttons[(current+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus()}}};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);lastFocus.current?.focus()}},[selected]);
 function confirm(){if(selected===null||working)return;const value=selected;setSelected(null);setWorking(true);timer.current=window.setTimeout(()=>{if(!onRedeem(value))setNotice('Unable to save this reward. Check the points balance and browser storage, then try again.');setWorking(false);timer.current=null},3000)}
 const entries:Reward[]=[1,2,3,4,5];
 return <main className="lr-page"><BackgroundArtwork className="lr-art"/><div className="lr-inner" inert={working}>
  <button className="lr-back" type="button" aria-label="Back to account" onClick={onBack}>←</button>
  <header className="lr-title"><span><Star/></span><h1>{state.points} Points</h1></header>
  <p className="lr-copy">Example: <b>100 points</b> for account creation, plus <b>100 points</b> per policy.<br/><small>*Automatic earning and expiry are not connected.</small></p>
  <p className="lr-demo">Demo only: stored on this device; no real quote discount.</p>
  <div className="lr-menu" aria-label="Loyalty options">{[['Points History','green'],['Earn Rewards','purple'],['My Rewards','blue']].map(([name,color])=><button type="button" key={name} onClick={()=>setNotice(`${name} is not connected yet.`)}><span className={`lr-medal lr-${color}`}><i>★</i></span>{name}</button>)}</div>
  <h2 className="lr-heading"><svg viewBox="0 0 40 40" fill="none" stroke="url(#loyalty-gradient)" strokeWidth="2.5" aria-hidden="true"><path d="M7 3h26l-8 15-5 5-5-5L7 3zm4 0 9 15L29 3M20 22a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"/></svg>Rewards</h2>
  <section className="lr-list" aria-label="Rewards">{entries.map(amount=>{const cost=amount*100,redeemed=state.redeemed.includes(amount),eligible=state.points>=cost;return <article className="lr-row" key={amount}><Badge type={redeemed||eligible?'ticket':'lock'}/><div className="lr-detail"><h3>£{amount} off</h3><p>Redeem for {cost} points</p></div>{redeemed?<span className="lr-redeemed">Redeemed</span>:eligible?<button className="lr-redeem" type="button" onClick={()=>setSelected(amount)} aria-label={`Redeem £${amount} off`}>Redeem</button>:<span className="lr-locked">{cost-state.points} points<br/> to go!</span>}</article>})}</section>
  {storageError&&<p role="alert" className="lr-storage-error">Browser storage is unavailable. Rewards cannot be saved.</p>}
 </div>
 {working&&<><div className="lr-wait-shade"/><LoadingOverlay centered/></>}
 {selected!==null&&<div className="lr-dialog-shade" onClick={()=>setSelected(null)}><section className="lr-dialog" role="dialog" aria-modal="true" aria-labelledby="redeem-title" aria-describedby="redeem-description" onClick={e=>e.stopPropagation()}><h2 id="redeem-title">Redeem this reward?</h2><div id="redeem-description"><p>Are you sure you would like to redeem this reward for <b>{selected*100} points</b>?</p><p>You will have <b>{state.points-selected*100} points remaining.</b></p><p>This demo reward is saved on this device only and cannot be applied to a real quote.</p></div><button ref={ok} type="button" className="lr-dialog-confirm" onClick={confirm}>Redeem</button><button type="button" className="lr-dialog-cancel" onClick={()=>setSelected(null)}>Cancel</button></section></div>}
 {notice&&<div className="lr-dialog-shade" onClick={()=>setNotice('')}><section className="lr-dialog lr-notice" role="alertdialog" aria-modal="true" aria-label="Loyalty information" onClick={e=>e.stopPropagation()}><p>{notice}</p><button type="button" className="lr-dialog-confirm" onClick={()=>setNotice('')}>OK</button></section></div>}
 </main>
}
