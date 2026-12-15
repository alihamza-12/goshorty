"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import HomeScreen from "@/components/HomeScreen";
import StartupGate from "@/components/StartupGate";

type NavigationState = { hasVisitedAnotherScreen: boolean; forward: boolean };
const NavigationContext = createContext<NavigationState>({ hasVisitedAnotherScreen: false, forward: false });

/** Track navigation only for this app load; a fresh load retains the original startup. */
export function AppNavigation({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [hasVisitedAnotherScreen, setHasVisitedAnotherScreen] = useState(false);
  const [forward, setForward] = useState(false);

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
    };
    const onHistoryNavigation = () => setForward(false);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onHistoryNavigation);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onHistoryNavigation);
    };
  }, []);

  return <NavigationContext.Provider value={{ hasVisitedAnotherScreen, forward }}>{children}</NavigationContext.Provider>;
}

export function useForwardNavigation() { return useContext(NavigationContext).forward; }

export function HomeEntry() {
  const { hasVisitedAnotherScreen } = useContext(NavigationContext);
  const router = useRouter();
  const [state, setState] = useState<"checking"|"signed-out"|"error">("checking");
  const [attempt,setAttempt] = useState(0);
  useEffect(() => {
    const controller=new AbortController(); let cancelled=false;
    const timeout=window.setTimeout(()=>controller.abort(),10000);
    const wait=new Promise<void>(resolve=>window.setTimeout(resolve,hasVisitedAnotherScreen?0:2100));
    async function check(){
      try {
        const response=await fetch('/api/auth/session',{credentials:'same-origin',cache:'no-store',signal:controller.signal});
        await wait; if(cancelled)return;
        if(response.ok){router.replace('/account');return;}
        if(response.status===401){setState('signed-out');return;}
        setState('error');
      }catch {await wait;if(!cancelled)setState('error');}finally{window.clearTimeout(timeout)}
    }
    void check(); return()=>{cancelled=true;window.clearTimeout(timeout);controller.abort()};
  },[router,hasVisitedAnotherScreen,attempt]);
  if(state==='checking')return <StartupGate/>;
  if(state==='error')return <main className="startup-error"><p role="alert">Unable to check your session. Please check your connection and try again.</p><button onClick={()=>{setState('checking');setAttempt(x=>x+1)}}>Try again</button></main>;
  return <div className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden bg-[#1C1E2B] shadow-2xl"><HomeScreen skipStartup/></div>;
}
