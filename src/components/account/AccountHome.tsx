'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import BackgroundArtwork from '@/components/BackgroundArtwork';
import LoadingOverlay from '@/components/LoadingOverlay';
import AccountLoadingShell from './AccountLoadingShell';
import LoyaltyRewards from './LoyaltyRewards';
import GoShare from './goshare/GoShare';
import AccountMenu from './menu/AccountMenu';
import SelectQuote from './SelectQuote';
import SupportingDocument from './SupportingDocument';
import PolicyPdfViewer from './PolicyPdfViewer';
import {useLocalLoyalty} from './loyalty-storage';
import {useAccountSession,useNavigationRouter} from '@/components/AppNavigation';
import {customerFetch,notifySessionLost} from '@/lib/auth/customer-client';
import {lookup,saveDraft,getDraft,getAccountHistory,storeAccountVehicle,recordAccountVehicle,type Vehicle} from '@/components/quote/storage';
import {getPolicyClock,type PolicyTimeData} from '@/lib/policy/london-time';
import type {HomeData} from '@/lib/customer/home-data';
import {localLogo} from '@/lib/vehicle-logos/catalog';

type Policy=HomeData['policies'][number];
type Screen='home'|'incident'|'select'|'loyalty'|'quotes'|'policies'|'goshare'|'menu'|'quote-select'|'policy-details';
const first=(name:string)=>name.trim().split(/\s+/)[0]||'';
const isoToday=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return `${p.find(x=>x.type==='year')?.value}-${p.find(x=>x.type==='month')?.value}-${p.find(x=>x.type==='day')?.value}`};
const londonTime=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
function dayLabel(date:string){const [y,m,d]=date.split('-').map(Number);return new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(Date.UTC(y,m-1,d))).replace(/^(\w+) /,'$1, ')}
function clockLabel(value:string|null){if(!value)return '—';const [h,m]=value.split(':').map(Number);if(!Number.isFinite(h)||!Number.isFinite(m))return '—';return `${h%12||12}:${String(m).padStart(2,'0')}${h>=12?'PM':'AM'}`}
function dateShort(date:string|null){if(!date)return '—';const x=new Date(date);if(Number.isNaN(x.getTime()))return '—';return `${new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'short'}).format(x).toUpperCase()} ${String(x.getUTCDate()).padStart(2,'0')}/${String(x.getUTCMonth()+1).padStart(2,'0')}`}
function remaining(ms:number){let s=Math.max(0,Math.ceil(ms/1000));const d=Math.floor(s/86400);s%=86400;const h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60);s%=60;return [d?`${d}d`:null,h?`${h}h`:null,`${m}m`,`${s}s`].filter(Boolean).join(' ')}
function duration(p:Policy){const w=getPolicyClock(p as PolicyTimeData,0).window;if(!w)return '—';let m=Math.round((w.expiryMs-w.startMs-60000)/60000);if(m<0)return '—';const days=Math.floor(m/1440);m%=1440;const h=Math.floor(m/60);m%=60;return [days?`${days} ${days===1?'day':'days'}`:'',h?`${h} ${h===1?'hour':'hours'}`:'',m?`${m} ${m===1?'minute':'minutes'}`:''].filter(Boolean).join(' ')||'0 minutes'}
function Icon({name}:{name:string}){const paths:Record<string,React.ReactNode>={
 Home:<path d="M3.5 10 12 3l8.5 7v10H4V10zm6 10v-7h5v7"/>,
 Quotes:<><path d="M4 12l1.3-4.8A2 2 0 0 1 7.2 5.7h9.6a2 2 0 0 1 1.9 1.5L20 12M3 10l2 1m16-1-2 1M5 12h14a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 19 19h-1v-1H6v1H5a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 5 12z"/><path d="M6.7 14.6h1.8m7 0h1.8"/></>,
 Policies:<><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6M9 16h6"/></>,
 GoShare:<><path d="M13.5 2.7A9.5 9.5 0 0 1 19 19M10.5 21.3A9.5 9.5 0 0 1 5 5"/><path d="m11.5 1 3 1.8-3 1.5M12.5 23l-3-1.8 3-1.5M7.2 11l.8-2.5h8l.8 2.5M7 11h10l.5 3.7H6.5L7 11zm1.2 3.7v1.4m7.6-1.4v1.4M9 12.7h.1m5.8 0h.1"/></>,
 Menu:<path d="M3 6h18M3 12h18M3 18h18"/>,
 Camera:<><path d="M4 7h4l2-3h4l2 3h4v12H4z"/><circle cx="12" cy="13" r="3"/></>,
 ArrowCircle:<><circle cx="12" cy="12" r="9.4"/><path d="M7.5 12h8.5m-3.5-3.5L16 12l-3.5 3.5"/></>,
 Incident:<><path d="m12 2 2 1.6 2.6-.2.9 2.4 2.3 1.1-.3 2.5L21 12l-1.5 2.6.3 2.5-2.3 1.1-.9 2.4-2.6-.2L12 22l-2-1.6-2.6.2-.9-2.4-2.3-1.1.3-2.5L3 12l1.5-2.6-.3-2.5 2.3-1.1.9-2.4 2.6.2z"/><path d="M12 7.2v5.4m0 3.2v.1"/></>,
 Heart:<><path d="M12 20s-8.5-5.3-8.5-10.3A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.7C20.5 14.7 12 20 12 20z"/><path d="M8 12h2l1-2 1.5 4L14 12h2"/></>,
 Phone:<path d="M6 3 4 5c-1 1 0 5 4 9s8 5 9 4l2-2-3.5-3-2 1.5c-1.5-.5-3.5-2.5-4-4L11 8 8 4z"/>,
 FilePlus:<><path d="M6 2.5h8l4 4V21H6zM14 2.5v4h4M12 10v7m-3.5-3.5h7"/></>,
 Share:<path d="M14 4l7 7-7 7v-4c-5 0-8 2-11 6 0-7 3-11 11-11z"/>};return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>}
function Flag(){return <svg viewBox="0 0 60 40" aria-hidden="true" className="ah-flag"><rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="white" strokeWidth="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0v40M0 20h60" stroke="white" strokeWidth="13"/><path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7"/></svg>}
function Plate({registration}:{registration:string}){return <div className="ah-plate"><span><Flag/><small>UK</small></span><b>{registration||'—'}</b></div>}

function Mark({make,logo}:{make:string;logo?:string}){
 const fallback=localLogo(make);const [failed,setFailed]=useState<string[]>([]);
 const src=logo&&!failed.includes(logo)?logo:fallback&&!failed.includes(fallback)?fallback:null;
 return <div className={`ah-mark${src?'':' ah-mark-text'}`}>{src?<Image src={src} width={76} height={52} alt={`${make} logo`} unoptimized referrerPolicy="no-referrer" onError={()=>setFailed(current=>[...current,src])}/>:make||'Vehicle'}</div>
}
function PolicyCard({policy,now,logo,style='active',onSelect,onAction,onShare,onBuy,onDocuments,onViewInfo}:{policy:Policy;now:number;logo?:string;style?:'active'|'quote'|'select'|'assigned'|'details';onSelect?:()=>void;onAction?:(label:string)=>void;onShare?:()=>void;onBuy?:()=>void;onDocuments?:()=>void;onViewInfo?:()=>void}){
 const clock=getPolicyClock(policy as PolicyTimeData,now), status=clock.status, vehicle=policy.vehicle;const total=clock.window?clock.window.expiryMs-clock.window.startMs:0;const progress=clock.window&&total>0?Math.max(0,Math.min(100,(now-clock.window.startMs)/total*100)):0;
 return <article className={`ah-policy ah-policy-${style} ah-clock-${status?.toLowerCase()||'unknown'}${onSelect?' ah-clickable':''}`} onClick={onSelect}>
  <div className="ah-policy-top"><Plate registration={vehicle?.registration||''}/>{(style==='active'||style==='details')&&<button aria-label="Share policy" type="button" className="ah-share" onClick={e=>{e.stopPropagation();if(onShare)onShare();else onAction?.('Sharing is not connected yet.')}}><Icon name="Share"/></button>}</div>
  <div className="ah-car"><Mark make={vehicle?.make||''} logo={logo}/><b>{[vehicle?.make,vehicle?.model,vehicle?.variant].filter(Boolean).join(' ').toUpperCase()||'Vehicle unavailable'}</b></div>
  <div className="ah-timing">
   {(style==='active'||style==='select'||style==='assigned'||style==='details')&&<span className={`ah-status ah-status-${status?.toLowerCase()||'unknown'}`}>{status||'Unavailable'}</span>}
   <div className="ah-line"><span>Start</span><i>•····</i><b>{duration(policy)}</b><i>····•</i><span>End</span></div>
   <div className="ah-date-row"><div><strong>{clockLabel(policy.startTime)}</strong><small>{dateShort(policy.startDate)}</small></div><div><strong>{clockLabel(policy.endTime)}</strong><small>{dateShort(policy.endDate)}</small></div></div>
   {(style==='active'||style==='details')&&status==='Active'&&clock.remainingMs!==null&&<><p className="ah-countdown">Policy ends in &nbsp; <b>{remaining(clock.remainingMs)}</b></p><div className="ah-progress"><span style={{width:`${progress}%`}}/></div></>}
   {(style==='active'||style==='details')&&status==='Upcoming'&&clock.remainingMs!==null&&<p className="ah-countdown">Policy starts in &nbsp; <b>{remaining(clock.remainingMs)}</b></p>}
  </div>
  {style==='active'&&<><div className="ah-action-row"><button onClick={()=>onDocuments?onDocuments():onAction?.('Policy documents are not available in the app yet.')}>Documents</button><button onClick={()=>onBuy?onBuy():onAction?.('Buying again is not connected yet.')}>Buy Again</button></div><button className="ah-outline" onClick={()=>onViewInfo?onViewInfo():onAction?.('Policy information is not available in the app yet.')}>View Policy Information</button></>}
  {style==='quote'&&<><div className="ah-ref"><b>Quote Reference</b><span>{policy.quoteReference||'Unavailable'}</span></div><div className="ah-buy"><strong>{policy.premiumAmount!==null?`£${policy.premiumAmount.toFixed(2)}`:'—'}</strong><button onClick={()=>onBuy?onBuy():onAction?.('Buying again is not connected yet.')}>Buy <Icon name="ArrowCircle"/></button></div></>}
 </article>
}
const PD_INSURERS:Record<string,{src:string;w:number;h:number}>={'kgm':{src:'/account/quote-kgm.png',w:235,h:91},'ageas':{src:'/account/quote-ageas.png',w:233,h:73},'somerset bridge':{src:'/account/quote-somerset.png',w:234,h:43}};
function PolicyDetails({policy,initial,holder,logo,now,onBack,onLogIncident}:{policy:Policy;initial:'documents'|'info';holder:string;logo?:string;now:number;onBack:()=>void;onLogIncident:()=>void}){
 const [supportingDocument,setSupportingDocument]=useState<'policy-wording'|'terms-of-business'|null>(null);
 const [activePdf,setActivePdf]=useState<{kind:'certificate'|'schedule'|'statement';title:string}|null>(null);
 const [front,setFront]=useState<'documents'|'info'>('documents'),[swapped,setSwapped]=useState(false),[tick,setTick]=useState(()=>new Date());
 const stack=useRef<HTMLDivElement>(null),swapLock=useRef(0);
 const viewedKey=`goshorty:viewed-documents:${policy.id}`,[viewed,setViewed]=useState<string[]>([]);
 useEffect(()=>{const id=window.setTimeout(()=>{try{const raw=window.localStorage.getItem(viewedKey),list=raw?JSON.parse(raw):[];setViewed(Array.isArray(list)?list.filter((x:unknown)=>typeof x==='string'):[])}catch{setViewed([])}},0);return()=>window.clearTimeout(id)},[viewedKey]);
 function openDocument(name:string){
  const docs:Record<string,{kind:'certificate'|'schedule'|'statement';title:string}>={
   'Certificate of insurance':{kind:'certificate',title:'Certificate of insurance'},
   'Policy schedule':{kind:'schedule',title:'Policy schedule'},
   'Statement of fact':{kind:'statement',title:'Statement of fact'},
  };
  const selected=docs[name];
  if(!selected)return;
  setActivePdf(selected);
  setViewed(current=>{if(current.includes(name))return current;const next=[...current,name];try{window.localStorage.setItem(viewedKey,JSON.stringify(next))}catch{}return next});
 }
 const supporting=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const id=window.setInterval(()=>setTick(new Date()),1000);return()=>window.clearInterval(id)},[]);
 useEffect(()=>{if(initial!=='info')return;const id=window.requestAnimationFrame(()=>{const el=supporting.current;if(el)window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+window.scrollY-345))});return()=>window.cancelAnimationFrame(id)},[initial]);
 const swap=useCallback(()=>{const now=Date.now();if(now<swapLock.current)return;swapLock.current=now+480;setSwapped(true);setFront(f=>f==='documents'?'info':'documents')},[]);
 useEffect(()=>{
  const el=stack.current;if(!el)return;let startY:number|null=null,done=false;
  const atBottom=()=>window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-3;
  function wheel(e:WheelEvent){if(Math.abs(e.deltaY)<4||Math.abs(e.deltaY)<Math.abs(e.deltaX)||!atBottom())return;e.preventDefault();swap()}
  function start(e:TouchEvent){startY=e.touches[0].clientY;done=false}
  function move(e:TouchEvent){if(startY===null||!atBottom())return;if(e.cancelable)e.preventDefault();if(!done&&Math.abs(startY-e.touches[0].clientY)>28){done=true;swap()}}
  function end(){startY=null}
  el.addEventListener('wheel',wheel,{passive:false});el.addEventListener('touchstart',start,{passive:true});el.addEventListener('touchmove',move,{passive:false});el.addEventListener('touchend',end);
  return()=>{el.removeEventListener('wheel',wheel);el.removeEventListener('touchstart',start);el.removeEventListener('touchmove',move);el.removeEventListener('touchend',end)}
 },[swap]);
 const insurerName=policy.insurer||'KGM',insurer=PD_INSURERS[insurerName.toLowerCase()]||null;
 const dayFmt=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'});
 const stamp=policy.startDate?`${dayFmt.format(new Date(policy.startDate))} ${clockLabel(policy.startTime).replace(/([0-9])(AM|PM)$/,'$1 $2')}`:'Unavailable';
 return <div className="pd-page">
  <div className="pd-head">
   <button className="ah-back" aria-label="Back" onClick={onBack}>←</button>
   <h1 className="ah-title">Your policy details</h1>
   <div className="ah-dashes" aria-hidden="true"/>
   <p className="pd-when">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>
    <span>{new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}).format(tick)}</span>
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M5 3 2.5 5.5M19 3l2.5 2.5"/></svg>
    <span>{new Intl.DateTimeFormat('en-GB',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(tick)}</span>
   </p>
  </div>
  <PolicyCard policy={policy} now={now} logo={logo} style="details"/>
  <h2 className="pd-supporting" ref={supporting}>
   <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" strokeWidth="1.7"><defs><linearGradient id="pd-grad" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#428cf1"/><stop offset="1" stopColor="#ce46f5"/></linearGradient></defs><g stroke="url(#pd-grad)"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></g></svg>
   Supporting Material
  </h2>
  <div ref={stack} className={`pd-stack pd-front-${front}`} role="group" tabIndex={0} aria-label="Scroll to switch between the Documents and Policy Details cards" onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();swap()}}}>
   <article className={`pd-card pd-info-card${front==='info'?' is-front':' is-back'}${swapped?' pd-enter':''}`}>
    <h3>Policy Details</h3>
    {insurer&&<Image className="pd-insurer" src={insurer.src} alt={insurerName} width={insurer.w} height={insurer.h} unoptimized/>}
    <dl className="pd-rows">
     <div><dt>Insurer</dt><dd>{insurerName}</dd></div>
     <div><dt>Policy №</dt><dd>{policy.policyNumber||policy.quoteReference||'Unavailable'}</dd></div>
     <div><dt>Policy Holder</dt><dd>{holder}</dd></div>
     <div><dt>Additional Driver</dt><dd>{policy.additionalDriver||'None'}</dd></div>
    </dl>
   </article>
   <article className={`pd-card pd-docs-card${front==='documents'?' is-front':' is-back'}${swapped?' pd-enter':''}`}>
    <h3>Documents</h3>
    <div className="pd-pills"><button type="button" onClick={()=>setSupportingDocument('policy-wording')}>Policy Wording</button><button type="button" onClick={()=>setSupportingDocument('terms-of-business')}>Terms of Business</button></div>
    <ul className="pd-docs">{['Certificate of insurance','Policy schedule','Statement of fact'].map(name=>{const seen=viewed.includes(name);return <li key={name}><button type="button" className="pd-doc" onClick={()=>openDocument(name)}><span className="pd-dot" aria-hidden="true">i</span><span className="pd-doc-text"><b>{name}</b><small>{stamp}</small></span><em className={seen?'':'is-new'}>{seen?'Viewed':'New'}</em></button></li>})}</ul>
   </article>
  </div>
  <button type="button" className="pd-incident" onClick={onLogIncident}>Log Incident</button>
  {supportingDocument&&<SupportingDocument kind={supportingDocument} onBack={()=>setSupportingDocument(null)}/>}
  {activePdf&&<PolicyPdfViewer key={`${policy.id}:${activePdf.kind}`} policyId={policy.id} kind={activePdf.kind} title={activePdf.title} onBack={()=>setActivePdf(null)}/>}
 </div>
}
function Calendar({value,onClose,onApply}:{value:string;onClose:()=>void;onApply:(value:string)=>void}){
 const [chosen,setChosen]=useState(value),[visible,setVisible]=useState(value.slice(0,7)),[editing,setEditing]=useState(false),[monthEdit,setMonthEdit]=useState(false);const [year,month]=visible.split('-').map(Number);const offset=(new Date(Date.UTC(year,month-1,1)).getUTCDay()+6)%7,days=new Date(Date.UTC(year,month,0)).getUTCDate();
 function move(delta:number){const d=new Date(Date.UTC(year,month-1+delta,1));setVisible(`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`)}
 return <div className="ah-overlay" onClick={onClose}><section className="ah-calendar" role="dialog" aria-modal="true" aria-label="Select date" onClick={e=>e.stopPropagation()}><h3>Select date <button type="button" className="ah-cal-edit" aria-label="Enter date manually" aria-pressed={editing} onClick={()=>setEditing(!editing)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 17.5V21h3.5L19 8.5 15.5 5zM14 6.5l3.5 3.5M17 3.5l1-1a1.5 1.5 0 0 1 2.1 0l1.4 1.4a1.5 1.5 0 0 1 0 2.1l-1 1"/></svg></button></h3>{editing&&<label className="ah-cal-manual">Enter date<input type="date" value={chosen} onChange={e=>{if(e.target.value){setChosen(e.target.value);setVisible(e.target.value.slice(0,7))}}}/></label>}<div className="ah-cal-head"><div className="ah-cal-month">{monthEdit?<input aria-label="Choose month and year" type="month" value={visible} onChange={e=>{if(e.target.value)setVisible(e.target.value)}} onBlur={()=>setMonthEdit(false)}/>:<button type="button" className="ah-cal-month-toggle" aria-label="Choose month and year" onClick={()=>setMonthEdit(true)}><strong>{new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)))}</strong> ▾</button>}</div><button aria-label="Previous month" onClick={()=>move(-1)}>‹</button><button aria-label="Next month" onClick={()=>move(1)}>›</button></div><div className="ah-cal-grid">{['M','T','W','T','F','S','S'].map((x,i)=><span key={i}>{x}</span>)}{Array.from({length:offset},(_,i)=><span key={`e${i}`}/>)}{Array.from({length:days},(_,i)=>{const v=`${visible}-${String(i+1).padStart(2,'0')}`;return <button className={chosen===v?'chosen':''} key={v} onClick={()=>setChosen(v)}>{i+1}</button>})}</div><div className="ah-cal-actions"><button onClick={onClose}>Cancel</button><button onClick={()=>onApply(chosen)}>OK</button></div></section></div>
}
type FooterTab='Home'|'Quotes'|'Policies'|'GoShare'|'Menu';
function AccountFooter({current,onNavigate}:{current:FooterTab;onNavigate:(tab:FooterTab)=>void}){
 return <nav className="ah-nav" aria-label="Account navigation">{(['Home','Quotes','Policies','GoShare','Menu'] as FooterTab[]).map(label=><button key={label} type="button" onClick={()=>onNavigate(label)} className={label===current?'current':''} aria-current={label===current?'page':undefined}><Icon name={label}/>{label}</button>)}</nav>
}
type PolicyFilter='All'|'Active'|'Upcoming'|'Expired';
function AccountCollection({mode,policies,customerId,now,logos,previews,reg,setReg,busy,onSearch,onNavigate,onAction,onShare,onBuy,onOpenDetails,onPolicies,onLogos,sessionLost}:{mode:'quotes'|'policies';policies:Policy[]|null;customerId:string;now:number;logos:Record<string,string>;previews:{registration:string;make:string;model:string;logo?:string}[];reg:string;setReg:(value:string)=>void;busy:boolean;onSearch:(value:string)=>void;onNavigate:(tab:FooterTab)=>void;onAction:(message:string)=>void;onShare:()=>void;onBuy:(policy:Policy)=>void;onOpenDetails:(policy:Policy,initial:'documents'|'info')=>void;onPolicies:(id:string,policies:Policy[])=>void;onLogos:(logos:Record<string,string>)=>void;sessionLost:()=>void}){
 const [pending,setPending]=useState(true),[failure,setFailure]=useState(''),[attempt,setAttempt]=useState(0),[filter,setFilter]=useState<PolicyFilter>('All');
 useEffect(()=>{let cancelled=false;const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),10000);
  async function load(){try{const response=await customerFetch('/api/customer/policies',{signal:controller.signal,cache:'no-store',credentials:'same-origin'});if(cancelled)return;if(response.status===401){sessionLost();return}if(!response.ok)throw Error();const body=await response.json();if(cancelled)return;if(!body?.success||!Array.isArray(body.policies))throw Error();onPolicies(customerId,body.policies);setFailure('');void customerFetch('/api/customer/logos',{method:'POST',headers:{'x-goshorty-logo-request':'1'},signal:controller.signal}).then(r=>r.ok?r.json():null).then(result=>{if(!cancelled&&result?.success&&result.logos&&typeof result.logos==='object')onLogos(result.logos)}).catch(()=>{});}catch{if(!cancelled)setFailure('Unable to load your policies. Please check your connection and try again.')}finally{window.clearTimeout(timeout);if(!cancelled)setPending(false)}}
  void load();return()=>{cancelled=true;controller.abort();window.clearTimeout(timeout)};
 },[attempt,customerId,onPolicies,onLogos,sessionLost]);
 const hasData=policies!==null,blocking=pending&&!hasData;
 const items=(policies||[]).map(policy=>({policy,clock:getPolicyClock(policy as PolicyTimeData,now)}));
 const active=items.filter(item=>item.clock.status==='Active').sort((a,b)=>a.clock.window!.expiryMs-b.clock.window!.expiryMs);
 const upcoming=items.filter(item=>item.clock.status==='Upcoming').sort((a,b)=>a.clock.window!.startMs-b.clock.window!.startMs);
 const expired=items.filter(item=>item.clock.status==='Expired').sort((a,b)=>b.clock.window!.expiryMs-a.clock.window!.expiryMs);
 const other=items.filter(item=>!['Active','Upcoming','Expired'].includes(item.clock.status||''));
 const ordered=[...active,...upcoming,...expired,...other];
 const displayed=filter==='All'?ordered:ordered.filter(item=>item.clock.status===filter);
 function retry(){setFailure('');setPending(true);setAttempt(x=>x+1)}
 return <><div className="ac-page" aria-busy={blocking||busy}>
  <div inert={blocking||busy}>
   <h1 className="ah-title">{mode==='quotes'?'Your quotes':'Policies'}</h1><div className="ah-dashes" aria-hidden="true"/>
   {mode==='quotes'?<><form className="ah-quote-form ac-search" onSubmit={e=>{e.preventDefault();onSearch(reg)}}><h2>Need a new quote?</h2><div className="ah-reg-input"><span><Flag/><small>UK</small></span><input aria-label="Vehicle registration" value={reg} onChange={e=>setReg(e.target.value.toUpperCase())} placeholder="ENTER REG"/>{reg.trim()?<button type="submit" aria-label="Find vehicle" disabled={busy}><Icon name="ArrowCircle"/></button>:<Link aria-label="Scan your plate" href="/scan"><Icon name="Camera"/></Link>}</div>{previews.length>0&&<div className="ah-recent-list" aria-label="Recent vehicles">{previews.map(v=><button type="button" key={v.registration} className="ah-recent-car" onClick={()=>onSearch(v.registration)}><Mark make={v.make} logo={v.logo}/><span><b>{v.registration}</b><small>{v.make} {v.model}</small></span></button>)}</div>}</form>
    {ordered.length>0&&<section className="ac-carousel" role="region" aria-label="Policies shown as quote cards" tabIndex={0}>{ordered.map(({policy})=><div className="ac-carousel-item" key={policy.id}><PolicyCard policy={policy} now={now} logo={logos[policy.id]} style="quote" onAction={onAction} onBuy={()=>onBuy(policy)}/></div>)}</section>}
    {hasData&&ordered.length===0&&<section className="ac-empty"><h2>No quotes available</h2><p>You do not have any policies to display here yet.</p></section>}
   </>:<><div className="ac-filters" aria-label="Filter policies">{(['All','Active','Upcoming','Expired'] as PolicyFilter[]).map(item=><button type="button" key={item} className={filter===item?'selected':''} aria-pressed={filter===item} onClick={()=>setFilter(item)}>{item}</button>)}</div>
    {displayed.length>0?<section className="ac-policy-list" aria-label="Policies">{displayed.map(({policy})=><PolicyCard key={policy.id} policy={policy} now={now} logo={logos[policy.id]} onAction={onAction} onShare={onShare} onBuy={()=>onBuy(policy)} onDocuments={()=>onOpenDetails(policy,'documents')} onViewInfo={()=>onOpenDetails(policy,'info')}/>)}</section>:hasData&&<section className="ac-empty"><h2>No policies available</h2><p>We&apos;re either unable to display your policies right now, or you do not have any policies to display. Please check back later</p></section>}
   </>}
   {failure&&(hasData?<div className="ac-refresh-warning" role="alert">Unable to refresh policies. Showing the last loaded data. <button type="button" onClick={retry}>Try again</button></div>:<section className="ac-empty ac-error"><h2>Unable to load policies</h2><p role="alert">{failure}</p><button type="button" onClick={retry}>Try again</button></section>)}
  </div>
  <AccountFooter current={mode==='quotes'?'Quotes':'Policies'} onNavigate={onNavigate}/>
 </div>{blocking&&<><div className="ac-loading-shade"/><LoadingOverlay centered/></>}</>
}
export default function AccountHome(){
 const router=useNavigationRouter();const mounted=useRef(false);const {markAuthenticated,sessionLost}=useAccountSession();const [incidentBack,setIncidentBack]=useState<'home'|'menu'|'policy-details'>('home');const [loyaltyBack,setLoyaltyBack]=useState<'home'|'menu'>('home'),[loggingOut,setLoggingOut]=useState(false);const [policyLoading,setPolicyLoading]=useState(false),[policyError,setPolicyError]=useState('');const [logos,setLogos]=useState<Record<string,string>>({});const [data,setData]=useState<HomeData|null>(null),[error,setError]=useState(''),[now,setNow]=useState(0);const [screen,setScreen]=useState<Screen>('home'),[help,setHelp]=useState(false),[calendar,setCalendar]=useState(false),[message,setMessage]=useState('');const [selected,setSelected]=useState<string|null>(null),[pending,setPending]=useState<string|null>(null);const [date,setDate]=useState(''),[time,setTime]=useState(''),[location,setLocation]=useState(''),[notes,setNotes]=useState(''),[reg,setReg]=useState(''),[busy,setBusy]=useState(false),[shareBusy,setShareBusy]=useState(false),[quoteSelect,setQuoteSelect]=useState<{policy:Policy;back:'home'|'quotes'|'policies'}|null>(null);const [policyDetails,setPolicyDetails]=useState<{policy:Policy;back:'home'|'quotes'|'policies';initial:'documents'|'info'}|null>(null);
 useEffect(()=>{
  const timer=window.setTimeout(()=>{
   try{
    if(window.sessionStorage.getItem('goshorty:open-screen')==='policies'){
     window.sessionStorage.removeItem('goshorty:open-screen');
     setScreen('policies');
    }
   }catch{}
  },0);
  return()=>window.clearTimeout(timer);
 },[]);
 const {loyalty,storageError,redeem}=useLocalLoyalty(data?.user.id);
 const onPolicies=useCallback((id:string,policies:Policy[])=>setData(current=>current?.user.id===id?{...current,policies}:current),[]);
 function changeScreen(next:Screen){setScreen(next);window.scrollTo(0,0)}
 function sharePolicy(){if(shareBusy)return;setShareBusy(true);window.setTimeout(()=>setShareBusy(false),1200)}
 function openQuoteSelect(policy:Policy,back:'home'|'quotes'|'policies'){setQuoteSelect({policy,back});changeScreen('quote-select')}
 function openPolicyDetails(policy:Policy,back:'home'|'quotes'|'policies',initial:'documents'|'info'){setPolicyDetails({policy,back,initial});changeScreen('policy-details');void customerFetch('/api/customer/home',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(body=>{const fresh=Array.isArray(body?.policies)?body.policies.find((p:Policy)=>p.id===policy.id):null;if(fresh)setPolicyDetails(current=>current&&current.policy.id===policy.id?{...current,policy:fresh}:current)}).catch(()=>{})}
 function logIncidentFromDetails(){if(!policyDetails)return;setSelected(policyDetails.policy.id);setIncidentBack('policy-details');changeScreen('incident')}
 const load=useCallback(async()=>{try{const r=await customerFetch('/api/customer/home',{cache:'no-store',credentials:'same-origin'});if(!mounted.current)return;if(r.status===401){sessionLost();return}if(!r.ok)throw Error();const d=await r.json();if(!mounted.current)return;if(!d?.success||!d?.user?.id||!Array.isArray(d.policies))throw Error();markAuthenticated(d.user.id);setData(d);setError('');void customerFetch('/api/customer/logos',{method:'POST',headers:{'x-goshorty-logo-request':'1'},credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(body=>{if(body?.success&&body.logos)setLogos(body.logos)}).catch(()=>{})}catch{if(mounted.current)setError('Unable to load your account. Please try again.')}},[markAuthenticated,sessionLost]);
 useEffect(()=>{mounted.current=true;queueMicrotask(()=>{void load();setNow(Date.now());setDate(isoToday());setTime(londonTime())});const interval=window.setInterval(()=>setNow(Date.now()),1000);const refresh=()=>{if(document.visibilityState==='visible')void load()};document.addEventListener('visibilitychange',refresh);return()=>{mounted.current=false;window.clearInterval(interval);document.removeEventListener('visibilitychange',refresh)}},[load]);
 // Reload the server's policy data periodically; the countdown is based on
 // absolute time and catches up immediately after backgrounding or sleep.
 useEffect(()=>{const i=window.setInterval(()=>void load(),60000);return()=>window.clearInterval(i)},[load]);
 async function lookupQuote(registration:string){if(!registration.trim()||busy||!data?.user.id)return;setBusy(true);try{const v=await lookup(registration,true),scope=data.user.id;if(!mounted.current)return;storeAccountVehicle(scope,v);saveDraft({vehicle:v,vehicleAnswers:{}},scope);const saved=await recordAccountVehicle(v.registration);if(!mounted.current)return;if(saved==='unauthorized'){sessionLost();return}saveDraft({recentSaveFailed:saved!=='saved'},scope);setReg('');router.push('/quote?account=1')}catch(e){if(!mounted.current)return;if(e instanceof Error&&e.message==='SESSION_EXPIRED'){notifySessionLost();return}setMessage(e instanceof Error?e.message:'Vehicle lookup is unavailable.')}finally{if(mounted.current)setBusy(false)}}
 async function refreshPolicies(){setPolicyLoading(true);setPolicyError('');try{const r=await customerFetch('/api/customer/policies',{cache:'no-store',credentials:'same-origin'});if(!mounted.current)return;if(r.status===401){sessionLost();return}if(!r.ok)throw Error();const body=await r.json();if(!body.success||!Array.isArray(body.policies))throw Error();setData(current=>current?{...current,policies:body.policies}:current);void customerFetch('/api/customer/logos',{method:'POST',headers:{'x-goshorty-logo-request':'1'},credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(b=>{if(b?.success&&b.logos)setLogos(b.logos)}).catch(()=>{})}catch{setPolicyError('Unable to refresh your policies. Please try again.')}finally{setPolicyLoading(false)}}
 async function signOut(){if(loggingOut)return;setLoggingOut(true);try{const r=await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error();setData(null);sessionLost()}catch{setMessage('Unable to sign out. Please try again.')}finally{setLoggingOut(false)}}
 function newQuote(e:React.FormEvent){e.preventDefault();void lookupQuote(reg)}
 function navigateFooter(tab:FooterTab){if(tab==='Home')changeScreen('home');else if(tab==='Quotes')changeScreen('quotes');else if(tab==='Policies')changeScreen('policies');else if(tab==='GoShare')changeScreen('goshare');else if(tab==='Menu')changeScreen('menu');else setMessage(`${tab} is not connected yet.`)}
 if(error&&!data)return <AccountLoadingShell error={error} onRetry={()=>{setError('');void load()}}/>;
 if(!data)return <AccountLoadingShell/>;
 if(screen==='loyalty'&&loyalty)return <LoyaltyRewards state={loyalty} onBack={()=>changeScreen(loyaltyBack)} onRedeem={redeem} storageError={storageError}/>;
 const sorted=data.policies;
 const classified=sorted.map(policy=>({policy,clock:getPolicyClock(policy as PolicyTimeData,now)}));
 const active=classified.filter(item=>item.clock.status==='Active').sort((a,b)=>a.clock.window!.expiryMs-b.clock.window!.expiryMs);
 const upcoming=classified.filter(item=>item.clock.status==='Upcoming').sort((a,b)=>a.clock.window!.startMs-b.clock.window!.startMs);
 const expired=classified.filter(item=>item.clock.status==='Expired').sort((a,b)=>b.clock.window!.expiryMs-a.clock.window!.expiryMs).map(item=>item.policy);
 const visible=[...active,...upcoming].map(item=>item.policy),recent=expired[0],earlierExpired=expired.slice(1),selectedPolicy=sorted.find(p=>p.id===selected);
 const weekday=new Intl.DateTimeFormat('en-GB',{weekday:'long',timeZone:'Europe/London'}).format(new Date(now));
 const previews:{registration:string;make:string;model:string;logo?:string}[]=[];
 function addPreview(v:{registration:string;make:string;model:string;logo?:string}){if(!v.registration||!v.make||!v.model)return;const key=v.registration.replace(/\s/g,'').toUpperCase();const old=previews.findIndex(x=>x.registration.replace(/\s/g,'').toUpperCase()===key);const savedLogo=old>=0?previews[old].logo:undefined;if(old>=0)previews.splice(old,1);previews.push({...v,logo:v.logo||savedLogo})}
 if(sorted[0]?.vehicle)addPreview({...sorted[0].vehicle,logo:logos[sorted[0].id]});
 for(const v of [...(data.recentVehicles||[])].reverse())addPreview(v);
 for(const v of getAccountHistory(data.user.id).reverse())addPreview(v as Vehicle);
 const recentSaveFailed=getDraft(data.user.id).recentSaveFailed===true;

 return <main className="ah-shell" aria-busy={busy||loggingOut}><BackgroundArtwork className="ah-background"/>{(busy||loggingOut)&&<LoadingOverlay centered/>}{error&&<p className="ah-stale" role="alert">Connection unavailable. Policy details may be out of date.</p>}
 {screen==='menu'?<AccountMenu key={data.user.id} userId={data.user.id} points={loyalty?.points??null} footer={<AccountFooter current="Menu" onNavigate={navigateFooter}/>} onLoyalty={()=>{setLoyaltyBack('menu');changeScreen('loyalty')}} onGoShare={()=>changeScreen('goshare')} onIncident={()=>{setIncidentBack('menu');changeScreen('incident')}} onLogout={()=>void signOut()} onProfileSaved={profile=>{setData(current=>current?.user.id===profile.id?{...current,user:{...current.user,fullName:`${profile.firstName} ${profile.lastName}`}}:current);void load()}}/>:screen==='goshare'?<GoShare key={data.user.id} userId={data.user.id} userName={data.user.fullName} footer={<AccountFooter current="GoShare" onNavigate={navigateFooter}/>}/>:screen==='quotes'||screen==='policies'?<AccountCollection key={screen} mode={screen} policies={Array.isArray(data.policies)?data.policies:null} customerId={data.user.id} now={now} logos={logos} previews={previews} reg={reg} setReg={setReg} busy={busy} onSearch={value=>void lookupQuote(value)} onNavigate={navigateFooter} onAction={setMessage} onShare={sharePolicy} onBuy={policy=>openQuoteSelect(policy,screen==='policies'?'policies':'quotes')} onOpenDetails={(policy,initial)=>openPolicyDetails(policy,screen==='policies'?'policies':'quotes',initial)} onPolicies={onPolicies} onLogos={setLogos} sessionLost={sessionLost}/>:screen==='home'?<><header className="ah-header"><div className="ah-brand"><b className="ah-logo">GoShorty</b><div className="brand-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div></div><button className="ah-incident-btn" onClick={()=>setHelp(true)}><Icon name="Incident"/> Log Incident</button></header><h1 className="ah-hello">Hello {first(data.user.fullName)}!</h1><p className="ah-weekday">Happy {weekday}</p>
 {visible.length>0&&loyalty&&<button type="button" className="ah-points ah-points-button" aria-label={`Loyalty points: ${loyalty.points}`} onClick={()=>{setLoyaltyBack('home');changeScreen('loyalty')}}><span><svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="points-gradient"><stop stopColor="#61e8a1"/><stop offset=".55" stopColor="#438fff"/><stop offset="1" stopColor="#c645f4"/></linearGradient></defs><path d="m24 4 5.6 12.4 13.4 1.6-9.9 9.2 2.5 13L24 33.7l-11.6 6.5 2.5-13L5 18l13.4-1.6z" fill="none" stroke="url(#points-gradient)" strokeWidth="2.8" strokeLinejoin="round"/></svg></span><div><b>{loyalty.points} <small>points</small></b><p>Here&apos;s how many loyalty points you&apos;ve earned.</p></div></button>}
 {visible.length>0?<section className="ah-active-list" aria-label="Your policies">{visible.map(p=><PolicyCard key={p.id} policy={p} now={now} logo={logos[p.id]} onAction={setMessage} onShare={sharePolicy} onBuy={()=>openQuoteSelect(p,'home')} onDocuments={()=>openPolicyDetails(p,'home','documents')} onViewInfo={()=>openPolicyDetails(p,'home','info')}/>)}</section>:<><form className="ah-quote-form" onSubmit={newQuote}><h2>Need a new quote?</h2><div className="ah-reg-input"><span><Flag/><small>UK</small></span><input aria-label="Vehicle registration" value={reg} onChange={e=>setReg(e.target.value.toUpperCase())} placeholder="ENTER REG"/>{reg.trim()?<button type="submit" aria-label="Find vehicle" disabled={busy}>{busy?'…':<Icon name="ArrowCircle"/>}</button>:<Link aria-label="Scan your plate" href="/scan"><Icon name="Camera"/></Link>}</div>{previews.length>0&&<div className="ah-recent-list" aria-label="Recent vehicles">{previews.map(v=><button type="button" key={v.registration} className="ah-recent-car" onClick={()=>void lookupQuote(v.registration)}><Mark make={v.make} logo={v.logo}/><span><b>{v.registration}</b><small>{v.make} {v.model}</small></span></button>)}</div>}{recentSaveFailed&&<p className="ah-recent-warning" role="status">The recent vehicle is available on this device, but could not be saved to your account.</p>}</form>{loyalty&&<button type="button" className="ah-points ah-points-button" aria-label={`Loyalty points: ${loyalty.points}`} onClick={()=>{setLoyaltyBack('home');changeScreen('loyalty')}}><span><svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="points-gradient"><stop stopColor="#61e8a1"/><stop offset=".55" stopColor="#438fff"/><stop offset="1" stopColor="#c645f4"/></linearGradient></defs><path d="m24 4 5.6 12.4 13.4 1.6-9.9 9.2 2.5 13L24 33.7l-11.6 6.5 2.5-13L5 18l13.4-1.6z" fill="none" stroke="url(#points-gradient)" strokeWidth="2.8" strokeLinejoin="round"/></svg></span><div><b>{loyalty.points} <small>points</small></b><p>Here&apos;s how many loyalty points you&apos;ve earned.</p></div></button>}<div className="ah-group-banner"><Image src="/account/goshare-group.jpg" alt="" width={192} height={193} loading="eager" unoptimized/><div><h2>Share with a group</h2><p>Discover GoShare sharing groups</p><span>GoShare <b aria-hidden="true">›</b></span></div></div></>}
 {recent&&<><h2 className="ah-section-title ah-recent-title">Most recent quote</h2><PolicyCard policy={recent} now={now} logo={logos[recent.id]} style="quote" onAction={setMessage} onBuy={()=>openQuoteSelect(recent,'home')}/>{earlierExpired.length>0&&<><h2 className="ah-section-title ah-recent-title">Earlier expired policies</h2><section className="ah-active-list" aria-label="Earlier expired policies">{earlierExpired.map(p=><PolicyCard key={p.id} policy={p} now={now} logo={logos[p.id]} style="quote" onAction={setMessage} onBuy={()=>openQuoteSelect(p,'home')}/>)}</section></>}</>}
 <AccountFooter current="Home" onNavigate={navigateFooter}/></>:<>{screen==='policy-details'?null:<button className="ah-back" aria-label="Back" onClick={()=>changeScreen(screen==='select'?'incident':screen==='incident'?incidentBack:screen==='quote-select'?(quoteSelect?.back??'home'):'home')}>←</button>}{screen==='incident'?<><h1 className="ah-title">Log an incident</h1><div className="ah-dashes"/><p className="ah-subtitle">Record all of the details of your incident here.</p><div className="ah-notice">Please note that this incident is recorded solely for your own records, and <strong><u>you must contact your insurer to make a claim.</u></strong> For information, your incident log is stored on your phone. This means that if you delete the GoShorty app, or move to a new device, any logged incidents will be deleted. Please make sure you make a note of any incident details if you ever decide to delete the app or upgrade your device. <strong>This form is not saved yet.</strong></div><section className="ah-form"><label>Assign to a policy <button className="ah-help-small" aria-label="Policy help" onClick={()=>setMessage('Select the policy that was active at the time of the incident.')}>ⓘ</button></label>{selectedPolicy?<><PolicyCard policy={selectedPolicy} now={now} logo={logos[selectedPolicy.id]} style="assigned"/><button className="ah-dark-btn" onClick={()=>setSelected(null)}>Remove Policy</button></>:<button className="ah-select" onClick={()=>{setPending(selected);changeScreen('select');void refreshPolicies()}}>Select a policy <b>›</b></button>}<label htmlFor="incident-date">Date</label><button id="incident-date" className="ah-field" onClick={()=>setCalendar(true)}>{date?dayLabel(date):'Select date'}</button><label htmlFor="incident-time">Time</label><input id="incident-time" type="time" value={time} onChange={e=>setTime(e.target.value)}/><label htmlFor="incident-location">Location</label><input id="incident-location" value={location} onChange={e=>setLocation(e.target.value)} placeholder="Enter a location"/><label htmlFor="incident-notes">Notes</label><textarea id="incident-notes" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Enter notes here..."/><button className="ah-dark-btn" onClick={()=>setMessage('The external party step will be added later.')}>Add External Party</button></section><button className="ah-green-btn" onClick={()=>setMessage('The next incident step will be added later. This incident has not been saved.')}>Continue <Icon name="ArrowCircle"/></button></>:screen==='select'?<><h1 className="ah-title">Select a policy</h1><div className="ah-dashes"/><p className="ah-subtitle">Select which insurance policy was active at the time of the incident.</p><div className="ah-selection-list">{policyLoading&&<LoadingOverlay/>}{sorted.map(p=><div key={p.id} className={pending===p.id?'ah-picked':''}><button type="button" className="ah-select-card" disabled={policyLoading} aria-label={`Select policy ${p.vehicle?.registration||'vehicle unavailable'}`} aria-pressed={pending===p.id} onClick={()=>setPending(p.id)}><PolicyCard policy={p} now={now} logo={logos[p.id]} style="select"/></button></div>)}{policyError&&<div role="alert">{policyError} <button type="button" onClick={()=>void refreshPolicies()}>Try again</button></div>}{!policyLoading&&!policyError&&!sorted.length&&<p>No policies available.</p>}</div><button className="ah-green-btn" disabled={!pending||policyLoading||!sorted.some(p=>p.id===pending)} onClick={()=>{setSelected(pending);changeScreen('incident')}}>Select &amp; Assign</button></>:screen==='quote-select'&&quoteSelect?<><SelectQuote policy={quoteSelect.policy} onMessage={setMessage}/></>:screen==='policy-details'&&policyDetails?<PolicyDetails policy={policyDetails.policy} initial={policyDetails.initial} holder={data.user.fullName} logo={logos[policyDetails.policy.id]} now={now} onBack={()=>changeScreen(policyDetails.back)} onLogIncident={logIncidentFromDetails}/>:null}</>}

 {help&&<div className="ah-help-overlay" onClick={()=>setHelp(false)}><section className="ah-help" role="dialog" aria-modal="true" aria-label="Do you need help?" onClick={e=>e.stopPropagation()}><button className="ah-close" onClick={()=>setHelp(false)}>Close</button><h2>{first(data.user.fullName)}, do you need help?</h2><p>Had an accident or incident? Log it here.</p><ul><li><span className="ah-help-icon"><Icon name="Heart"/></span>It is important to keep a record of any accident or incident that you’re involved in.</li><li><span className="ah-help-icon"><Icon name="Phone"/></span>We’ll help you to record what happened, and where &amp; when it occurred.</li><li><span className="ah-help-icon"><Icon name="FilePlus"/></span>Remember to ensure that you, your passengers and anyone else involved in the incident is safe as your immediate priority.</li></ul><a className="ah-green-btn" href="tel:999">Contact Emergency</a><button className="ah-dark-btn" onClick={()=>{setHelp(false);setIncidentBack('home');changeScreen('incident')}}>Log Incident</button></section></div>}
 {calendar&&date&&<Calendar value={date} onClose={()=>setCalendar(false)} onApply={v=>{setDate(v);setCalendar(false)}}/>}
 {message&&<div className="ah-overlay" onClick={()=>setMessage('')}><div className="ah-message" role="alertdialog" aria-modal="true" onClick={e=>e.stopPropagation()}><p>{message}</p><button onClick={()=>setMessage('')}>OK</button></div></div>}
 {shareBusy&&<><div className="ah-share-shade"/><LoadingOverlay centered/></>}
 </main>
}
