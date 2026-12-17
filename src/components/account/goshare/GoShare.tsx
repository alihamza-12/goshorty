'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import Image from 'next/image';
import LoadingOverlay from '@/components/LoadingOverlay';
import './goshare.css';

type Group={id:string;name:string};
type View='overview'|'create'|'detail';
type Dialog='delete'|'member'|'vehicle'|null;
function readGroups(key:string):Group[]{
 const raw=localStorage.getItem(key);if(raw===null)return [];
 const data:unknown=JSON.parse(raw);
 if(!Array.isArray(data)||!data.every(item=>item&&typeof item.id==='string'&&item.id.length>0&&typeof item.name==='string'&&item.name.trim().length>0&&item.name.length<=40)||new Set(data.map(item=>item.id)).size!==data.length)throw Error('Invalid saved groups');
 return data as Group[];
}
function Icon({type}:{type:'car'|'people'|'arrow'|'plus'|'trash'}){
 const paths={car:<><path d="M4 12l1.3-4.8A2 2 0 0 1 7.2 5.7h9.6a2 2 0 0 1 1.9 1.5L20 12M3 10l2 1m16-1-2 1M5 12h14a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 19 19h-1v-1H6v1H5a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 5 12z"/><path d="M7 14.5h1m7 0h1"/></>,people:<><circle cx="10" cy="7" r="3.2"/><path d="M3.5 19v-1c0-3 2.7-5 6.5-5s6.5 2 6.5 5v1H3.5ZM16 4.7a3 3 0 0 1 0 5.8M17.7 13c2.3.6 3.8 2.3 3.8 4.5V19h-3"/></>,arrow:<><circle cx="12" cy="12" r="9.3"/><path d="M7.5 12h9m-3.8-4 4 4-4 4"/></>,plus:<><circle cx="12" cy="12" r="9.3"/><path d="M12 7.8v8.4M7.8 12h8.4"/></>,trash:<><path d="M5 7h14M9 7V4h6v3m-8 0 1 13h8l1-13M10 10v7m4-7v7"/></>};
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}
function Mark(){return <span className="gs-mark">GoShare</span>}
function Dashes(){return <div className="gs-dashes" aria-hidden="true"/>}
function Summary(){return <div className="gs-summary"><span><Icon type="car"/>0 Vehicles</span><span><Icon type="people"/>1 Member</span></div>}
export default function GoShare({userId,userName,footer}:{userId:string;userName:string;footer:ReactNode}){
 const [groups,setGroups]=useState<Group[]|null>(null),[view,setView]=useState<View>('overview'),[name,setName]=useState(''),[selected,setSelected]=useState<string|null>(null),[dialog,setDialog]=useState<Dialog>(null),[error,setError]=useState('');
 const focusBefore=useRef<HTMLElement|null>(null),dialogRef=useRef<HTMLElement>(null),current=groups?.find(group=>group.id===selected),key=`goshorty-local-groups-v1:${userId.toLowerCase()}`;
 useEffect(()=>{
  let active=true;function load(){try{if(!/^[a-f0-9]{24}$/i.test(userId))throw Error('Invalid account');const next=readGroups(key);if(active){setGroups(next);setError('')}}catch{if(active){setGroups(null);setError('Unable to read your saved groups on this device. Please check browser storage.')}}}
  load();const onStorage=(event:StorageEvent)=>{if(event.key===key||event.key===null)load()};window.addEventListener('storage',onStorage);return()=>{active=false;window.removeEventListener('storage',onStorage)};
 },[key,userId]);
 const shownView=view==='detail'&&groups!==null&&!current?'overview':view;
 const shownDialog=dialog==='delete'&&!current?null:dialog;
 useEffect(()=>{let active=true;if(view==='detail'&&groups!==null&&!current)queueMicrotask(()=>{if(active){setSelected(null);setDialog(null);setView('overview')}});return()=>{active=false}},[view,groups,current]);
 useEffect(()=>{
  if(!shownDialog)return;focusBefore.current=document.activeElement instanceof HTMLElement?document.activeElement:null;const oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();setDialog(null)}else if(event.key==='Tab'){const buttons=Array.from(dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')||[]);if(buttons.length){event.preventDefault();const index=buttons.indexOf(document.activeElement as HTMLButtonElement);buttons[(index+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus()}}};
  document.addEventListener('keydown',onKey);return()=>{document.body.style.overflow=oldOverflow;document.removeEventListener('keydown',onKey);focusBefore.current?.focus()};
 },[shownDialog]);
 function save(next:Group[]){try{localStorage.setItem(key,JSON.stringify(next));setGroups(next);setError('');return true}catch{setError('Unable to save groups on this device. Please check browser storage and try again.');return false}}
 function change(next:View){setView(next);window.scrollTo(0,0)}
 function create(event:React.FormEvent){event.preventDefault();const clean=name.trim();if(!clean||name.length>40||groups===null)return;try{const latest=readGroups(key);const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');if(save([{id,name:clean},...latest])){setName('');change('overview')}}catch{setError('Unable to save groups on this device. Please check browser storage and try again.')}}
 function deleteGroup(){if(!current)return;try{const latest=readGroups(key);if(save(latest.filter(item=>item.id!==current.id))){setDialog(null);setSelected(null);change('overview')}}catch{setError('Unable to delete this group on this device. Please check browser storage and try again.')}}
 function open(group:Group){setSelected(group.id);change('detail')}
 if(groups===null&&!error)return <div className="gs-loading"><LoadingOverlay centered/></div>;
 return <div className={`gs-page gs-view-${shownView}`}>
  {shownView==='overview'?<>
   {groups?.length?<><h1 className="gs-heading">Your <span className="gs-green">GoShare</span> groups</h1><Dashes/><div className="gs-group-list">{groups.map(group=><button className="gs-group-card" type="button" key={group.id} onClick={()=>open(group)}><div className="gs-group-header"><strong>{group.name}</strong><span>Admin</span></div><Summary/></button>)}</div><button type="button" className="gs-action gs-new" onClick={()=>{setName('');change('create')}}>Start a New Share Group <Icon type="plus"/></button></>:<><h1 className="gs-heading">Your <Mark/></h1><Dashes/><p className="gs-intro">Create a sharing group with your friends &amp; family and share your vehicles together.</p><Image className="gs-hero" src="/account/goshare-hero.jpg" width={548} height={470} alt="Friends standing together beside a car" priority unoptimized/><div className="gs-info"><ul><li>Create a GoShare group with your friends &amp; family</li><li>Each of you adds your vehicles to the group</li><li>Everyone has access to the group’s vehicles to temporarily insure with GoShorty</li><li>Need a car or van for your trip? Use GoShare!</li></ul></div><button type="button" className="gs-action gs-create-account" disabled={groups===null} onClick={()=>{setName('');change('create')}}>Create an Account <Icon type="arrow"/></button></>}
   <p className="gs-local-note">Groups are saved on this device only and are not shared.</p>{footer}
  </>:shownView==='create'?<><button type="button" className="gs-back" aria-label="Back to GoShare" onClick={()=>change('overview')}>←</button><div className="gs-progress" aria-label="Step 1">{Array.from({length:7},(_,i)=><i key={i} className={i===0?'active':''}/>)}</div><h1 className="gs-heading gs-create-title">Create a <Mark/> group</h1><p className="gs-intro gs-create-intro">Create a new GoShare group.</p><form id="gs-form" onSubmit={create}><div className="gs-input-card"><label htmlFor="gs-group-name">Group Name</label><input id="gs-group-name" value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your group name" maxLength={40} autoComplete="off"/><div className="gs-counter" aria-live="polite">{name.length}/40</div></div><button type="submit" className="gs-action gs-continue" disabled={!name.trim()||groups===null}>Continue <Icon type="arrow"/></button></form></>:current?<><button type="button" className="gs-back" aria-label="Back to GoShare groups" onClick={()=>change('overview')}>←</button><h1 className="gs-heading gs-detail-heading">{current.name}</h1><Dashes/><Summary/><button type="button" className="gs-action gs-add-vehicle" onClick={()=>setDialog('vehicle')}>Add a vehicle</button><h2 className="gs-members-heading"><span><Icon type="people"/></span>Group Members</h2><div className="gs-member"><strong>{userName}</strong><span>Admin</span><b aria-hidden="true">›</b></div><button type="button" className="gs-action gs-add-member" onClick={()=>setDialog('member')}>Add a New Member</button><button type="button" className="gs-delete" onClick={()=>setDialog('delete')}>Delete Group <Icon type="trash"/></button><p className="gs-local-note">This group exists only on this device and is not shared.</p></>:null}
  {error&&<p className="gs-error" role="alert">{error}</p>}
  {shownDialog&&<div className="gs-dialog-shade" onClick={()=>setDialog(null)}><section ref={dialogRef} className="gs-dialog" role="dialog" aria-modal="true" aria-labelledby="gs-dialog-title" aria-describedby="gs-dialog-text" onClick={e=>e.stopPropagation()}>{dialog==='delete'&&current?<><h2 id="gs-dialog-title">Delete {current.name} Share Group?</h2><div id="gs-dialog-text"><p>Please confirm that you would like to delete your GoShare Group.</p><p>Deleting this group cannot be undone, and the group will have to be recreated.</p></div><button type="button" className="gs-dialog-primary" onClick={deleteGroup}>Delete Group</button><button type="button" className="gs-dialog-secondary" onClick={()=>setDialog(null)}>Cancel</button>{error&&<p className="gs-dialog-error" role="alert">{error}</p>}</>:<><h2 id="gs-dialog-title">{dialog==='member'?'Add a New Member':'Add a vehicle'}</h2><p id="gs-dialog-text">{dialog==='member'?'You cannot add any user yet because you created this group now.':'Adding a vehicle is not available yet.'}</p><button type="button" className="gs-dialog-primary" onClick={()=>setDialog(null)}>OK</button></>}</section></div>}
 </div>
}
