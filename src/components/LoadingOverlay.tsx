'use client';

import {useEffect,useRef,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';

// Keep the page underneath visible but not interactive while a blocking request runs.
let activeOverlays=0;
let blocked:HTMLElement[]=[];
let observer:MutationObserver|null=null;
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
 const overlay=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!ready)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(activeOverlays++===0){
   blocked=[];blockBackground();observer=new MutationObserver(blockBackground);observer.observe(document.body,{childList:true});
   overlay.current?.focus({preventScroll:true});
  }
  return()=>{if(--activeOverlays===0){observer?.disconnect();observer=null;blocked.forEach(el=>{el.inert=false});blocked=[];if(previous?.isConnected&&!previous.inert)previous.focus({preventScroll:true})}else{queueMicrotask(()=>{const visible=Array.from(document.querySelectorAll<HTMLElement>('.loading-overlay')).find(el=>getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none');visible?.focus({preventScroll:true})})}};
 },[ready]);
 if(!ready)return null;
 return createPortal(<div ref={overlay} className="loading-overlay" role="status" aria-label="Loading GoShorty" aria-live="polite" tabIndex={-1}><span className="loading-overlay-spinner" aria-hidden="true"/></div>,document.body);
}
