"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import HomeScreen from "@/components/HomeScreen";
import SplashScreen from "@/components/SplashScreen";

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
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden bg-[#1C1E2B] shadow-2xl">
      <HomeScreen skipStartup={hasVisitedAnotherScreen} />
      {!hasVisitedAnotherScreen && <SplashScreen />}
    </div>
  );
}
