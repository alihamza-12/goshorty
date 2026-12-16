"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import HomeScreen from "@/components/HomeScreen";
import StartupGate from "@/components/StartupGate";
import LoadingOverlay, {captureNavigationSnapshot,clearNavigationSnapshot,finishNavigationSnapshot} from "@/components/LoadingOverlay";
import {StartupVisibilityContext} from "@/components/StartupVisibilityContext";
import {clearAccountSessionData} from "@/components/quote/storage";

type NavigationState = { hasVisitedAnotherScreen: boolean; forward: boolean; authenticatedId: string | null; markAuthenticated: (id:string)=>void; sessionLost: ()=>void; beginNavigation:(href:string,fromPath?:string)=>void };
const NavigationContext = createContext<NavigationState>({ hasVisitedAnotherScreen: false, forward: false, authenticatedId:null, markAuthenticated:()=>{},sessionLost:()=>{},beginNavigation:()=>{} });

/** Track navigation only for this app load; a fresh load retains the original startup. */
export function AppNavigation({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [hasVisitedAnotherScreen, setHasVisitedAnotherScreen] = useState(false);
  const [forward, setForward] = useState(false);
  const [opening,setOpening]=useState(true);
  const [navigating,setNavigating]=useState(false);
  const navRef=useRef<{from:string;to:string;started:number;timer:number}|null>(null);
  useEffect(()=>{
    let cancelled=false;
    const finish=()=>{if(!cancelled)setOpening(false)};
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wordmark=document.querySelector<HTMLElement>('.startup-gate .splash-wordmark');
    const animation=wordmark?.getAnimations().find(item=>(item as CSSAnimation).animationName==='wordmark-out');
    const timer=window.setTimeout(finish,reduced?350:1200);
    if(!reduced&&animation)void animation.finished.then(finish,()=>{});
    return()=>{cancelled=true;window.clearTimeout(timer)};
  },[]);
  const beginNavigation=useCallback((href:string,fromPath?:string)=>{
    try{
      const url=new URL(href,window.location.href);if(url.origin!==window.location.origin)return;
      const from=fromPath??window.location.pathname, current=window.location.pathname+window.location.search;
      if(url.pathname===from && (fromPath!==undefined||url.pathname+url.search===current))return;
      if(navRef.current)window.clearTimeout(navRef.current.timer);
      captureNavigationSnapshot();
      const started=Date.now(),entry={from,to:url.pathname,started,timer:0};
      entry.timer=window.setTimeout(()=>{if(navRef.current===entry){navRef.current=null;setNavigating(false);finishNavigationSnapshot()}},8000);
      navRef.current=entry;setNavigating(true);
    }catch{}
  },[]);
  useEffect(()=>{
    const entry=navRef.current;if(!entry)return;
    if(pathname===entry.from&&entry.to!==entry.from)return;
    window.clearTimeout(entry.timer);
    entry.timer=window.setTimeout(()=>{if(navRef.current===entry){navRef.current=null;setNavigating(false);finishNavigationSnapshot()}},Math.max(0,300-(Date.now()-entry.started)));
  },[pathname,navigating]);
  useEffect(()=>()=>{if(navRef.current)window.clearTimeout(navRef.current.timer)},[]);
  const router=useRouter();
  const [authenticatedId,setAuthenticatedId]=useState<string|null>(null);
  const [lost,setLost]=useState(false);
  const [sessionError,setSessionError]=useState(false);
  const idRef=useRef<string|null>(null), lostRef=useRef(false);
  const sessionLost=useCallback(()=>{if(lostRef.current)return;clearNavigationSnapshot();lostRef.current=true;if(idRef.current)clearAccountSessionData(idRef.current);idRef.current=null;setAuthenticatedId(null);setSessionError(false);setLost(true);router.replace('/');},[router]);
  const markAuthenticated=useCallback((id:string)=>{if(!/^[a-f0-9]{24}$/i.test(id)||lostRef.current)return;if(idRef.current&&idRef.current!==id){sessionLost();return}idRef.current=id;setAuthenticatedId(id)},[sessionLost]);
  useEffect(()=>{if(pathname==='/'&&lostRef.current){lostRef.current=false;queueMicrotask(()=>setLost(false))}},[pathname]);
  useEffect(()=>{
    const onUnauthorized=()=>{if(pathname==='/account'||pathname==='/quote')sessionLost()};window.addEventListener('goshorty-session-lost',onUnauthorized);
    return()=>window.removeEventListener('goshorty-session-lost',onUnauthorized);
  },[sessionLost,pathname]);
  // UI is rechecked on navigation, foreground and periodically. The server is
  // authoritative; client state never grants access to any customer API.
  useEffect(()=>{
    if(!authenticatedId || (pathname!=='/account'&&pathname!=='/quote'))return;
    let cancelled=false,inFlight=false;
    const check=async()=>{if(inFlight||document.visibilityState==='hidden')return;inFlight=true;const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),8000);
      try{const r=await fetch('/api/auth/session',{credentials:'same-origin',cache:'no-store',signal:controller.signal});
        if(cancelled)return;if(r.status===401){sessionLost();return}
        if(!r.ok)throw Error();const body=await r.json();if(cancelled)return;
        if(!body?.success||!body?.user?.id)throw Error();if(body.user.id!==idRef.current){sessionLost();return}setSessionError(false);
      }catch{if(!cancelled)setSessionError(true)}finally{window.clearTimeout(timeout);inFlight=false}};
    void check();const timer=window.setInterval(check,5000);const visible=()=>{if(document.visibilityState==='visible')void check()};
    document.addEventListener('visibilitychange',visible);window.addEventListener('focus',visible);window.addEventListener('pageshow',visible);window.addEventListener('goshorty-session-recheck',visible);
    return()=>{cancelled=true;window.clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('focus',visible);window.removeEventListener('pageshow',visible);window.removeEventListener('goshorty-session-recheck',visible)};
  },[authenticatedId,pathname,sessionLost]);

  useEffect(() => {
    if (pathname !== "/") queueMicrotask(() => setHasVisitedAnotherScreen(true));
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const element = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(element instanceof HTMLAnchorElement) || element.origin !== window.location.origin || element.target || element.hasAttribute("download")) return;
      const isBack = element.classList.contains("flow-back") || element.classList.contains("scan-close") || element.classList.contains("flow-new-quote") || element.pathname === "/";
      setForward(!isBack);
      beginNavigation(element.href);
    };
    const onHistoryNavigation = () => {setForward(false);beginNavigation(window.location.href,pathname)};
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onHistoryNavigation);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onHistoryNavigation);
    };
  }, [beginNavigation,pathname]);

  // Always render the route on the initial render so Next.js can validate its
  // segment. The splash blocks visibility and interaction until startup ends;
  // customer data still comes exclusively from authenticated server APIs.
  return <NavigationContext.Provider value={{ hasVisitedAnotherScreen, forward,authenticatedId,markAuthenticated,sessionLost,beginNavigation }}><StartupVisibilityContext.Provider value={opening}>
    <div data-app-screen hidden={opening} inert={opening} style={opening?undefined:{display:'contents'}}>{lost ? <LoadingOverlay/> : sessionError&&authenticatedId&&(pathname==='/account'||pathname==='/quote') ? <main className="startup-error"><p role="alert">Unable to verify your session. Please check your connection and try again.</p><button onClick={()=>window.dispatchEvent(new Event('goshorty-session-recheck'))}>Try again</button></main> : children}{navigating&&!lost&&<LoadingOverlay/>}</div>
    {opening&&<StartupGate/>}
  </StartupVisibilityContext.Provider></NavigationContext.Provider>;
}

export function useForwardNavigation() { return useContext(NavigationContext).forward; }
export function useAccountSession(){return useContext(NavigationContext)}
/** Use for programmatic route changes so they receive the same spinner as links. */
export function useNavigationRouter(){
  const router=useRouter();const {beginNavigation}=useContext(NavigationContext);
  return useMemo(()=>({...router,
    push:(...args:Parameters<typeof router.push>)=>{beginNavigation(args[0]);router.push(...args)},
    replace:(...args:Parameters<typeof router.replace>)=>{beginNavigation(args[0]);router.replace(...args)},
  }),[router,beginNavigation]);
}

export function HomeEntry() {
  const { markAuthenticated } = useContext(NavigationContext);
  const router = useNavigationRouter();
  const [state, setState] = useState<"checking"|"signed-out"|"error">("checking");
  const [attempt,setAttempt] = useState(0);
  useEffect(() => {
    const controller=new AbortController(); let cancelled=false;
    const timeout=window.setTimeout(()=>controller.abort(),10000);
    async function check(){
      try {
        const response=await fetch('/api/auth/session',{credentials:'same-origin',cache:'no-store',signal:controller.signal});
        if(cancelled)return;
        if(response.ok){const body=await response.json();if(cancelled)return;if(!body?.success||!body?.user?.id){setState('error');return}markAuthenticated(body.user.id);router.replace('/account');return;}
        if(response.status===401){setState('signed-out');return;}
        setState('error');
      }catch {if(!cancelled)setState('error');}finally{window.clearTimeout(timeout)}
    }
    void check(); return()=>{cancelled=true;window.clearTimeout(timeout);controller.abort()};
  },[router,attempt,markAuthenticated]);
  if(state==='checking')return <LoadingOverlay/>;
  if(state==='error')return <main className="startup-error"><p role="alert">Unable to check your session. Please check your connection and try again.</p><button onClick={()=>{setState('checking');setAttempt(x=>x+1)}}>Try again</button></main>;
  return <div className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden bg-[#1C1E2B] shadow-2xl"><HomeScreen skipStartup/></div>;
}
