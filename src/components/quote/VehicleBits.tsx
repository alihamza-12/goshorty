'use client';
import {useEffect,useState} from 'react';
import Image from 'next/image';
import {notifySessionLost} from '@/lib/auth/customer-client';
import {localLogo,makeKey} from '@/lib/vehicle-logos/catalog';
import type {Vehicle} from './storage';

export function UkFlag(){return <svg viewBox="0 0 60 40" className="q-uk-flag" aria-hidden="true"><rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="white" strokeWidth="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0v40M0 20h60" stroke="white" strokeWidth="13"/><path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7"/></svg>}
export function Plate({registration}:{registration:string}) {return <div className="q-plate"><div className="q-uk"><UkFlag/><small>UK</small></div><strong>{registration}</strong></div>}

function safeRemote(value:unknown){if(typeof value!=='string'||value.length>2048)return null;try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='cdn.goshorty.co.uk'&&!u.port&&!u.username&&!u.password&&!u.hash&&u.pathname.startsWith('/Strata/Manufacturer_logos/')&&/\.(png|jpe?g|webp)$/i.test(u.pathname)?u.href:null}catch{return null}}
export function MakeMark({make,registration,authenticated=false}:{make:string;registration?:string;authenticated?:boolean}) {
 const fallback=localLogo(make);const [remote,setRemote]=useState<{registration:string;make:string;url:string}|null>(null),[failed,setFailed]=useState<string[]>([]);
 useEffect(()=>{if(!registration)return;const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),6000);
  void fetch('/api/vehicle-logo',{method:'POST',headers:{'Content-Type':'application/json','x-goshorty-logo-request':'1',...(authenticated?{'x-goshorty-account-request':'1'}:{})},body:JSON.stringify({registration}),cache:'no-store',signal:controller.signal}).then(r=>{if(authenticated&&r.status===401)notifySessionLost();return r.ok?r.json():null}).then(body=>{const url=safeRemote(body?.logo);if(!controller.signal.aborted&&body?.success&&url)setRemote({registration,make,url})}).catch(()=>{}).finally(()=>clearTimeout(timeout));
  return()=>{clearTimeout(timeout);controller.abort()};
 },[registration,make,authenticated]);
 const candidate=remote&&remote.registration===registration&&remote.make===make?remote.url:null;
 const src=candidate&&!failed.includes(candidate)?candidate:fallback&&!failed.includes(fallback)?fallback:null;
 const vauxhallFallback=!!src&&src===fallback&&makeKey(make)==='VAUXHALL';
 return <div className={`q-mark${src?'':' q-mark-label'}${vauxhallFallback?' q-vauxhall-fallback':''}`}>{src?<><Image src={src} width={70} height={60} alt={`${make} logo`} unoptimized referrerPolicy="no-referrer" onError={()=>setFailed(items=>[...items,src])}/>{vauxhallFallback&&<span className="q-logo-word" aria-hidden="true">VAUXHALL</span>}</>:<span>{make||'Vehicle'}</span>}</div>
}
export function Recent({vehicles,onPick}:{vehicles:Vehicle[];onPick:(v:Vehicle)=>void}) {if(!vehicles.length)return null;return <div className="q-recent" aria-label="Recent vehicles">{vehicles.map(v=><button type="button" key={v.registration} className="q-recent-item" onClick={()=>onPick(v)}><MakeMark make={v.make}/><span className="q-recent-info"><b>{v.registration}</b><small>{v.make} {v.model}</small></span></button>)}</div>}
export function Arrow(){return <span aria-hidden="true" className="q-arrow">➜</span>}
export function CameraIcon(){return <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>}
