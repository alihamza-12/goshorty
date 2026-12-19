'use client';
import {useRef,useState} from 'react';
import Image from 'next/image';
import type {HomeData} from '@/lib/customer/home-data';
import './select-quote.css';

type Policy=HomeData['policies'][number];
type QuoteOption={id:string;name:string;logo:string;price:number;w:number;h:number};
const options:QuoteOption[]=[
 {id:'kgm',name:'KGM',logo:'/account/quote-kgm.png',price:19.51,w:235,h:91},
 {id:'ageas',name:'Ageas',logo:'/account/quote-ageas.png',price:20.39,w:233,h:73},
 {id:'somerset',name:'Somerset Bridge',logo:'/account/quote-somerset.png',price:20.35,w:234,h:43}
];
function clockLabel(value:string|null){if(!value)return '—';const [h,m]=value.split(':').map(Number);if(!Number.isFinite(h)||!Number.isFinite(m))return '—';return `${h%12||12}:${String(m).padStart(2,'0')}${h>=12?'PM':'AM'}`}
function dateShort(date:string|null){if(!date)return '—';const x=new Date(date);if(Number.isNaN(x.getTime()))return '—';return `${new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'short'}).format(x).toUpperCase()} ${String(x.getUTCDate()).padStart(2,'0')}/${String(x.getUTCMonth()+1).padStart(2,'0')}`}
function Flag(){return <svg viewBox="0 0 60 40" aria-hidden="true" className="ah-flag"><rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="white" strokeWidth="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0v40M0 20h60" stroke="white" strokeWidth="13"/><path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7"/></svg>}
function Plate({registration}:{registration:string}){return <div className="ah-plate"><span><Flag/><small>UK</small></span><b>{registration||'—'}</b></div>}

export default function SelectQuote({policy,onMessage}:{policy:Policy;onMessage:(message:string)=>void}){
 const [claimed,setClaimed]=useState(false),[duration,setDuration]=useState('1 hour'),[expanded,setExpanded]=useState(false);
 const carousel=useRef<HTMLDivElement>(null);
 const vehicle=policy.vehicle;
 function wheel(e:React.WheelEvent<HTMLDivElement>){const el=carousel.current;if(!el)return;if(Math.abs(e.deltaY)>Math.abs(e.deltaX))el.scrollBy({left:e.deltaY,behavior:'smooth'})}
 function shownPrice(price:number){const total=Math.round((claimed?price-1:price)*100);return {pounds:Math.floor(total/100),pence:String(total%100).padStart(2,'0')}}
 return <div className="sq-page">
  <h1 className="ah-title">Select a quote</h1>
  <div className="ah-dashes" aria-hidden="true"/>
  <section className="sq-policy" aria-label="Related policy details">
   <Plate registration={vehicle?.registration||''}/>
   <b className="sq-car">{[vehicle?.make,vehicle?.model,vehicle?.variant].filter(Boolean).join(' ').toUpperCase()||'Vehicle unavailable'}</b>
   <div className="sq-times">
    <div><small>Start time</small><strong>{clockLabel(policy.startTime)}</strong><span>{dateShort(policy.startDate)}</span></div>
    <div><small>End time</small><strong>{clockLabel(policy.endTime)}</strong><span>{dateShort(policy.endDate)}</span></div>
   </div>
  </section>
  <div className="sq-peek" aria-hidden="true"><i/><i/></div>
  <div className="sq-carousel" ref={carousel} onWheel={wheel} tabIndex={0} role="region" aria-label="Quote options">
   {options.map(option=>{const {pounds,pence}=shownPrice(option.price);return <article className="sq-card" key={option.id}>
    <div className="sq-card-top"><Image src={option.logo} alt={option.name} width={option.w} height={option.h} unoptimized/><p className="sq-price"><b>£{pounds}</b><span>.{pence}</span></p></div>
    <div className="sq-excess"><span>Compulsory Excess:</span><b>£500</b></div>
    <button type="button" className="sq-buy" onClick={()=>onMessage('You cannot buy the same policy yet.')}>Buy Now <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9.4"/><path d="M7.5 12h8.5m-3.5-3.5L16 12l-3.5 3.5"/></svg></button>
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
