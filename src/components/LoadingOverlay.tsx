'use client';

import {useContext,useEffect,useRef,useSyncExternalStore} from 'react';
import {StartupVisibilityContext} from './StartupVisibilityContext';
import LoadingPlaceholder from './LoadingPlaceholder';
import {createPortal} from 'react-dom';

// Keep the page underneath inert while the loading overlay is displayed.
let activeOverlays=0;
let blocked:HTMLElement[]=[];
let observer:MutationObserver|null=null;
let previousOverflow='';
let snapshot:HTMLDivElement|null=null;
let navigationPending=false;
function removeSnapshotWhenDone(){
 queueMicrotask(()=>{if(!navigationPending&&activeOverlays===0){snapshot?.remove();snapshot=null}});
}
export function clearNavigationSnapshot(){navigationPending=false;snapshot?.remove();snapshot=null}
export function captureNavigationSnapshot(){
 navigationPending=true;
 if(snapshot)return;
 const source=document.querySelector<HTMLElement>('[data-app-screen]');
 if(!source||source.hidden||!source.querySelector('main'))return;
 const copy=source.cloneNode(true) as HTMLElement;
 copy.hidden=false;copy.inert=true;copy.style.display='block';copy.setAttribute('aria-hidden','true');
 const originalFields=source.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select');
 const copiedFields=copy.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select');
 originalFields.forEach((field,index)=>{
  const target=copiedFields[index];if(!target)return;
  if(field instanceof HTMLInputElement&&field.type==='password'){target.removeAttribute('value');target.value=field.value?'••••••':''}
  else target.value=field.value;
  if(field instanceof HTMLInputElement&&target instanceof HTMLInputElement)target.checked=field.checked;
 });
 copy.querySelectorAll<HTMLElement>('[id]').forEach(el=>{if(!(el instanceof SVGElement))el.removeAttribute('id')});
 const frame=document.createElement('div');frame.className='navigation-snapshot';frame.inert=true;frame.setAttribute('aria-hidden','true');
 const content=document.createElement('div');content.className='navigation-snapshot-content';content.style.top=`${-window.scrollY}px`;content.append(copy);frame.append(content);document.body.append(frame);snapshot=frame;
}
export function finishNavigationSnapshot(){navigationPending=false;removeSnapshotWhenDone()}
function blockBackground(){
 for(const el of Array.from(document.body.children)){
  if(el instanceof HTMLElement&&!el.classList.contains('loading-overlay')&&!el.inert){blocked.push(el);el.inert=true}
 }
}
const subscribe=()=>()=>{};
const clientSnapshot=()=>true;
const serverSnapshot=()=>false;

export default function LoadingOverlay(){
 const ready=useSyncExternalStore(subscribe,clientSnapshot,serverSnapshot);
 const opening=useContext(StartupVisibilityContext);
 const overlay=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!ready||opening)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(activeOverlays++===0){
   blocked=[];previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';blockBackground();observer=new MutationObserver(blockBackground);observer.observe(document.body,{childList:true});
   overlay.current?.focus({preventScroll:true});
  }
  return()=>{if(--activeOverlays===0){observer?.disconnect();observer=null;document.body.style.overflow=previousOverflow;blocked.forEach(el=>{el.inert=false});blocked=[];removeSnapshotWhenDone();if(previous?.isConnected&&!previous.inert)previous.focus({preventScroll:true})}else{queueMicrotask(()=>{const visible=Array.from(document.querySelectorAll<HTMLElement>('.loading-overlay')).find(el=>getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none');visible?.focus({preventScroll:true})})}};
 },[ready,opening]);
 if(!ready||opening)return null;
 return createPortal(<div ref={overlay} className="loading-overlay" role="status" aria-label="Loading GoShorty" aria-live="polite" tabIndex={-1}>
  <LoadingPlaceholder/>
 </div>,document.body);
}
