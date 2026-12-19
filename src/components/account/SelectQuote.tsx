'use client';
import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import type {HomeData} from '@/lib/customer/home-data';
import './select-quote.css';

type Policy=HomeData['policies'][number];
type QuoteOption={id:string;name:string;logo:string;offset:number;w:number;h:number};
const STEP_MS=620;
type Duration={kind:'hours'|'days'|'weeks';amount:number;start:'now'|'date';date:string};
const KINDS=[{id:'hours' as const,name:'Hours',unit:'hour',max:23},{id:'days' as const,name:'Days',unit:'day',max:28},{id:'weeks' as const,name:'Weeks',unit:'week',max:4}];
function label(kind:Duration['kind'],amount:number){const unit=KINDS.find(k=>k.id===kind)!.unit;return `${amount} ${unit}${amount===1?'':'s'}`}
function todayIso(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function dateLabel(iso:string){const [y,m,d]=iso.split('-');return `${d}/${m}/${y}`}
const options:QuoteOption[]=[
 {id:'kgm',name:'KGM',logo:'/account/quote-kgm.png',offset:0,w:235,h:91},
 {id:'ageas',name:'Ageas',logo:'/account/quote-ageas.png',offset:0.88,w:233,h:73},
 {id:'somerset',name:'Somerset Bridge',logo:'/account/quote-somerset.png',offset:0.84,w:234,h:43},
 {id:'allianz',name:'Allianz',logo:'/account/quote-allianz.png',offset:0.02,w:235,h:60}
];
export default function SelectQuote({policy,onMessage}:{policy?:Policy;onMessage:(message:string)=>void}){
 const [claimed,setClaimed]=useState(false),[applied,setApplied]=useState<Duration>({kind:'hours',amount:1,start:'now',date:''}),[expanded,setExpanded]=useState(false),[pos,setPos]=useState({a:0,p:0});
 const [draft,setDraft]=useState<Duration>(applied);
 const active=pos.a,count=options.length;
 const base=typeof policy?.premiumAmount==='number'&&Number.isFinite(policy.premiumAmount)?policy.premiumAmount:19.51;
 const lock=useRef(0),touchY=useRef<number|null>(null);
 function step(direction:1|-1){const now=Date.now();if(now<lock.current)return;lock.current=now+STEP_MS*.75;setPos({a:(active+direction+count)%count,p:active})}
 const deck=useRef<HTMLDivElement>(null),stepRef=useRef(step);useEffect(()=>{stepRef.current=step});
 useEffect(()=>{const el=deck.current;if(!el)return;function wheel(e:WheelEvent){if(Math.abs(e.deltaY)<4||Math.abs(e.deltaY)<Math.abs(e.deltaX))return;e.preventDefault();stepRef.current(e.deltaY>0?1:-1)}el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[]);
 function touchStart(e:React.TouchEvent<HTMLDivElement>){touchY.current=e.touches[0].clientY}
 function touchMove(e:React.TouchEvent<HTMLDivElement>){if(touchY.current===null)return;const dy=touchY.current-e.touches[0].clientY;if(Math.abs(dy)>28){touchY.current=null;step(dy>0?1:-1)}}
 function key(e:React.KeyboardEvent<HTMLDivElement>){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();step(e.key==='ArrowDown'?1:-1)}}
 function shownPrice(offset:number){const total=Math.max(0,Math.round((base+offset-(claimed?1:0))*100));return {pounds:Math.floor(total/100),pence:String(total%100).padStart(2,'0')}}
 return <div className="sq-page">
  <div className="sq-steps" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i} className={i<4?`on on${i}`:''}/>)}</div>
  <h1 className="ah-title">Select a quote</h1>
  <div className="sq-deck" ref={deck} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={()=>{touchY.current=null}} onKeyDown={key} tabIndex={0} role="region" aria-label="Quote options">
   <i className="sq-peek p2" aria-hidden="true"/><i className="sq-peek p1" aria-hidden="true"/>
   {options.map((option,i)=>{const {pounds,pence}=shownPrice(option.offset);const rel=(i-active+count)%count,was=(i-pos.p+count)%count;const state=rel===0?'front':rel===count-1?'back1':rel===count-2?'back2':'next';const jump=(was===count-2&&rel===1)||(was===1&&rel===count-2);return <article className={`sq-card sq-${state}${jump?' sq-jump':''}`} key={option.id} aria-hidden={rel!==0}>
    <div className="sq-card-top"><Image src={option.logo} alt={option.name} width={option.w} height={option.h} unoptimized/><p className="sq-price"><b>£{pounds}</b><span>.{pence}</span></p></div>
    <div className="sq-excess"><span>Compulsory Excess:</span><b>£500</b></div>
    <button type="button" className="sq-buy" tabIndex={rel===0?0:-1} onClick={()=>onMessage('You cannot buy the same policy yet.')}>Buy Now <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9.4"/><path d="M7.5 12h8.5m-3.5-3.5L16 12l-3.5 3.5"/></svg></button>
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
   <button type="button" className="sq-duration-head" aria-expanded={expanded} onClick={()=>{if(!expanded)setDraft(applied);setExpanded(!expanded)}}><span><b>Edit Duration</b><small>{label(applied.kind,applied.amount)} <i aria-hidden="true">•</i> {applied.start==='date'&&applied.date?dateLabel(applied.date):'Immediate'}</small></span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg></button>
   {expanded&&<div className="sq-duration-body">
    <div className="sq-field"><span id="sq-type-label">Duration Type</span>
     <div className="sq-seg three" role="group" aria-labelledby="sq-type-label">{KINDS.map(k=><button type="button" key={k.id} className={draft.kind===k.id?'selected':''} aria-pressed={draft.kind===k.id} onClick={()=>setDraft({...draft,kind:k.id,amount:1})}>{k.name}</button>)}</div></div>
    <div className="sq-field"><label htmlFor="sq-length">How long do you need cover for?</label>
     <div className="sq-select"><select id="sq-length" value={draft.amount} onChange={e=>setDraft({...draft,amount:Number(e.target.value)})}>{Array.from({length:KINDS.find(k=>k.id===draft.kind)!.max},(_,i)=>i+1).map(n=><option key={n} value={n}>{label(draft.kind,n)}</option>)}</select>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg></div></div>
    <div className="sq-field"><span id="sq-start-label">Start Date</span>
     <div className="sq-seg two" role="group" aria-labelledby="sq-start-label"><button type="button" className={draft.start==='now'?'selected':''} aria-pressed={draft.start==='now'} onClick={()=>setDraft({...draft,start:'now'})}>Immediate Start</button><button type="button" className={draft.start==='date'?'selected':''} aria-pressed={draft.start==='date'} onClick={()=>setDraft({...draft,start:'date'})}>Select Date</button></div>
     {draft.start==='date'&&<input className="sq-date" type="date" aria-label="Start date" min={todayIso()} value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/>}</div>
    <button type="button" className="sq-update" disabled={draft.start==='date'&&!draft.date} onClick={()=>{setApplied(draft);setExpanded(false)}}>Update Quotes</button>
   </div>}
  </section>
  <p className="sq-disclaimer">GoShorty offers Quotes from a range of insurers, covering varying situations that our customers may require temporary insurance for. It is important that you read and understand our Assumptions and Eligibility Criteria before purchasing any policy from this website.</p>
 </div>
}
