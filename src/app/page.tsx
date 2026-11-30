"use client";

import { useEffect, useState } from "react";
import SplashScreen from "@/components/SplashScreen";
import HomeScreen from "@/components/HomeScreen";

export default function Home() {
  const [showHome, setShowHome] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const homeTimer = window.setTimeout(() => setShowHome(true), 1250);
    const splashTimer = window.setTimeout(() => setShowSplash(false), 1700);
    return () => { window.clearTimeout(homeTimer); window.clearTimeout(splashTimer); };
  }, []);

  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[430px] overflow-hidden bg-[#1C1E2B] shadow-2xl">
      {showHome && <HomeScreen />}
      {showSplash && <SplashScreen />}
    </div>
  );
}
