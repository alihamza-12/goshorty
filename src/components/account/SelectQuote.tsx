'use client';
import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import type {HomeData} from '@/lib/customer/home-data';
import './select-quote.css';

type Policy=HomeData['policies'][number];
type QuoteOption={id:string;name:string;logo:string;price:number;w:number;h:number};
const STEP_MS=620;
const options:QuoteOption[]=[
 {id:'kgm',name:'KGM',logo:'/account/quote-kgm.png',price:19.51,w:235,h:91},
 {id:'ageas',name:'Ageas',logo:'/account/quote-ageas.png',price:20.39,w:233,h:73},
 {id:'somerset',name:'Somerset Bridge',logo:'/account/quote-somerset.png',price:20.35,w:234,h:43},
 {id:'allianz',name:'Allianz',logo:'/account/quote-allianz.png',price:19.53,w:235,h:60}
];
export default function SelectQuote({onMessage}:{policy?:Policy;onMessage:(message:string)=>void}){
 const [claimed,setClaimed]=useState(false),[duration,setDuration]=useState('1 hour'),[expanded,setExpanded]=useState(false),[active,setActive]=useState(0);
 const lock=useRef(0),touchY=useRef<number|null>(null);
 function step(direction:1|-1){const now=Date.now();if(now<lock.current)return;const next=Math.min(options.length-1,Math.max(0,active+direction));if(next===active)return;lock.current=now+STEP_MS*.75;setActive(next)}
 const deck=useRef<HTMLDivElement>(null),stepRef=useRef(step);stepRef.current=step;
 useEffect(()=>{const el=deck.current;if(!el)return;function wheel(e:WheelEvent){if(Math.abs(e.deltaY)<4||Math.abs(e.deltaY)<Math.abs(e.deltaX))return;e.preventDefault();stepRef.current(e.deltaY>0?1:-1)}el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[]);
 function touchStart(e:React.TouchEvent<HTMLDivElement>){touchY.current=e.touches[0].clientY}
 function touchMove(e:React.TouchEvent<HTMLDivElement>){if(touchY.current===null)return;const dy=touchY.current-e.touches[0].clientY;if(Math.abs(dy)>28){touchY.current=null;step(dy>0?1:-1)}}
 function key(e:React.KeyboardEvent<HTMLDivElement>){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();step(e.key==='ArrowDown'?1:-1)}}
 function shownPrice(price:number){const total=Math.round((claimed?price-1:price)*100);return {pounds:Math.floor(total/100),pence:String(total%100).padStart(2,'0')}}
 return <div className="sq-page">
  <div className="sq-steps" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i} className={i<4?`on on${i}`:''}/>)}</div>
  <h1 className="ah-title">Select a quote</h1>
  <div className="sq-deck" ref={deck} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={()=>{touchY.current=null}} onKeyDown={key} tabIndex={0} role="region" aria-label="Quote options">
   <i className="sq-peek p2" aria-hidden="true"/><i className="sq-peek p1" aria-hidden="true"/>
   {options.map((option,i)=>{const {pounds,pence}=shownPrice(option.price);const depth=active-i;const state=depth<0?'next':depth===0?'front':depth===1?'back1':depth===2?'back2':'back3';return <article className={`sq-card sq-${state}`} key={option.id} aria-hidden={depth!==0}>
    <div className="sq-card-top"><Image src={option.logo} alt={option.name} width={option.w} height={option.h} unoptimized/><p className="sq-price"><b>£{pounds}</b><span>.{pence}</span></p></div>
    <div className="sq-excess"><span>Compulsory Excess:</span><b>£500</b></div>
    <button type="button" className="sq-buy" tabIndex={depth===0?0:-1} onClick={()=>onMessage('You cannot buy the same policy yet.')}>Buy Now <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9.4"/><path d="M7.5 12h8.5m-3.5-3.5L16 12l-3.5 3.5"/></svg></button>
    <p className="sq-caption">Proceed to review details</p>
   </article>})}
  </div>
  <h2 className="sq-rewards-title">Your Rewards <span className="sq-help" aria-hidden="true">?</span></h2>
  <div className="sq-reward">
   <span className="sq-ticket" aria-hidden="true"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2 2 2 0 0 0 0 4 2 2 0 0 1 0 4 2 2 0 0 1-2 2H6a2 2 0 0 1-2-2 2 2 0 0 0 0-4 2 2 0 0 1 0-4z"/><path d="M14 7v10" strokeDasharray="2 2"/></svg></i></span>
   <div><b>£1 off</b><small>Expires on 16/03/2027</small></div>
   <button type="button" className="sq-claim" disabled={claimed} onClick={()=>setClaimed(true)}>{claimed?'Claimed':'Claim'}</button>
  </div>
  <section className={`sq-duration${expanded?' expanded':''}`}>
   <button type="button" className="sq-duration-head" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><span><b>Edit Duration</b><small>{duration} • Immediate</small></span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg></button>
   {expanded&&<div className="sq-duration-body">
    <button type="button" className="sq-immediate">Immediate</button>
    <div className="sq-chips">{['1 hour','6 hours','1 day'].map(option=><button type="button" key={option} className={duration===option?'selected':''} aria-pressed={duration===option} onClick={()=>setDuration(option)}>{option}</button>)}</div>
   </div>}
  </section>
  <p className="sq-disclaimer">GoShorty offers Quotes from a range of insurers, covering varying situations that our customers may require temporary insurance for. It is important that you read and understand our Assumptions and Eligibility Criteria before purchasing any policy from this website.</p>
 </div>
}
