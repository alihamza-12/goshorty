"use client";
import LoadingOverlay from '@/components/LoadingOverlay';

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useNavigationRouter } from "@/components/AppNavigation";
import { Recent } from "@/components/quote/VehicleBits";
import { getHistory, lookup, saveDraft, storeVehicle, type Vehicle } from "@/components/quote/storage";
import "@/app/quote/quote.css";
import BackgroundArtwork from "@/components/BackgroundArtwork";

function UkFlag() {
  return <svg viewBox="0 0 60 40" aria-hidden="true" className="uk-flag"><rect width="60" height="40" fill="#012169"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="white" strokeWidth="8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0 V40 M0 20 H60" stroke="white" strokeWidth="13"/><path d="M30 0 V40 M0 20 H60" stroke="#c8102e" strokeWidth="7"/></svg>;
}

function CameraIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="camera-icon"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>;
}

function ContinueIcon() {
  return <svg className="continue-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 12h8m-4-4 4 4-4 4"/></svg>;
}

export default function HomeScreen({ skipStartup = false, suppressHistory = false }: { skipStartup?: boolean; suppressHistory?: boolean }) {
  const router = useNavigationRouter();
  const [recent, setRecent] = useState<Vehicle[]>([]);
  useEffect(() => { if(!suppressHistory) queueMicrotask(() => setRecent(getHistory())); }, [suppressHistory]);
  const [reg, setReg] = useState("");
  const [message, setMessage] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const homeRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const fullHeightRef = useRef(0);
  const mounted = useRef(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  const hasRegistration = reg.trim().length > 0;

  async function findVehicle(registration: string) {
    if (lookingUp || !registration.trim()) return;
    setLookingUp(true);
    try {
      const vehicle = await lookup(registration);
      if(!mounted.current)return;
      storeVehicle(vehicle);
      saveDraft({ vehicle, vehicleAnswers: {} });
      setReg("");
      setKeyboardOpen(false);
      router.push("/quote");
    } catch (error) {
      if(mounted.current)setMessage(error instanceof Error ? error.message : "Vehicle lookup is temporarily unavailable. Please try again.");
    } finally { if(mounted.current)setLookingUp(false); }
  }
  function handleLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void findVehicle(reg);
  }

  useEffect(() => {
    const updateViewport = () => {
      const focused = document.activeElement === inputRef.current;
      const visibleHeight = window.visualViewport?.height ?? window.innerHeight;
      const previousHeight = fullHeightRef.current;
      if (!previousHeight || (!focused && visibleHeight >= previousHeight * 0.8)) {
        fullHeightRef.current = window.innerHeight;
        homeRef.current?.style.setProperty("--home-layout-height", `${window.innerHeight}px`);
        homeRef.current?.style.setProperty("--home-vh", `${window.innerHeight / 100}px`);
      }
      if (focused) {
        const hasTouchKeyboard = window.matchMedia("(pointer: coarse)").matches || visibleHeight < fullHeightRef.current * 0.8;
        setKeyboardOpen(hasTouchKeyboard);
        if (hasTouchKeyboard) window.scrollTo(0, 0);
      } else {
        setKeyboardOpen(false);
      }
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    window.visualViewport?.addEventListener("resize", updateViewport);
    return () => {
      window.removeEventListener("resize", updateViewport);
      window.visualViewport?.removeEventListener("resize", updateViewport);
    };
  }, []);

  useEffect(() => {
    if (!recent.length || !cardRef.current || !homeRef.current) return;
    const update = () => { if (cardRef.current && homeRef.current) homeRef.current.style.setProperty('--recent-card-bottom', `${cardRef.current.offsetTop + cardRef.current.offsetHeight}px`); };
    const observer = new ResizeObserver(update);
    observer.observe(cardRef.current);
    window.addEventListener('resize', update);
    update();
    return () => { observer.disconnect(); window.removeEventListener('resize', update); };
  }, [recent, keyboardOpen]);

  return (
    <main ref={homeRef} className={`home-screen${recent.length ? " home-has-history" : ""}${skipStartup ? " home-no-startup" : ""}${keyboardOpen ? " home-typing" : ""}`}>
      <BackgroundArtwork className="home-art" />
      {lookingUp&&<LoadingOverlay centered/>}
      <header className="home-brand"><h1>GoShorty</h1><div className="brand-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div></header>
      <section ref={cardRef} className="quote-card" aria-label="Start a new quote">
        <p>Get cover from <strong>1 hour to 28 days in an instant.</strong><br/>Enter your vehicle registration to start a quote.</p>
        <h2>Start a new quote</h2>
        <form id="registration-form" onSubmit={handleLookup}>
          <div className="reg-input"><div className="uk-badge"><UkFlag/><span>UK</span></div><input ref={inputRef} aria-label="Vehicle registration" disabled={lookingUp} value={reg} onChange={(e) => setReg(e.target.value.toUpperCase())} onFocus={() => { if (window.matchMedia("(pointer: coarse)").matches) { setKeyboardOpen(true); window.requestAnimationFrame(() => window.scrollTo(0, 0)); } }} onBlur={() => setKeyboardOpen(false)} placeholder="ENTER REG" autoCapitalize="characters" autoComplete="off" autoCorrect="off" enterKeyHint="done" spellCheck={false}/>{hasRegistration && <button className="reg-arrow" type="submit" disabled={lookingUp} aria-label="Continue with registration" onPointerDown={(e) => e.preventDefault()}><ContinueIcon/></button>}</div>
        </form>
        <Recent vehicles={suppressHistory?[]:recent} onPick={(v) => { void findVehicle(v.registration); }} />
      </section>
      {hasRegistration ? <button className="home-button scan-button reg-continue" type="submit" disabled={lookingUp} form="registration-form" onPointerDown={(e) => e.preventDefault()}>Continue <ContinueIcon/></button> : <Link className="home-button scan-button" href="/scan">Scan your Plate <CameraIcon/></Link>}
      <div className="or-divider" aria-hidden="true"><span/>OR<span/></div>
      <Link className="home-button quote-button" href="/retrieve">Have an existing Quote or Policy?</Link>
      <Link className="home-button sign-in-button" href="/sign-in">Already have an account? Sign in</Link>
      {message && <div className="dialog-overlay" onClick={() => setMessage("")}><div className="dialog" role="dialog" aria-modal="true" aria-label="Vehicle lookup result" onClick={(e) => e.stopPropagation()}><p>{message}</p><button type="button" onClick={() => setMessage("")}>OK</button></div></div>}
    </main>
  );
}
