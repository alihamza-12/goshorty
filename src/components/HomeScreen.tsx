"use client";

import { useState } from "react";
import Link from "next/link";
import BackgroundArtwork from "@/components/BackgroundArtwork";

function UkFlag() {
  return <svg viewBox="0 0 60 40" aria-hidden="true" className="uk-flag"><rect width="60" height="40" fill="#012169"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="white" strokeWidth="8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0 V40 M0 20 H60" stroke="white" strokeWidth="13"/><path d="M30 0 V40 M0 20 H60" stroke="#c8102e" strokeWidth="7"/></svg>;
}

function CameraIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="camera-icon"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>;
}

export default function HomeScreen({ skipStartup = false }: { skipStartup?: boolean }) {
  const [reg, setReg] = useState("");
  const [message, setMessage] = useState("");
  return (
    <main className={`home-screen${skipStartup ? " home-no-startup" : ""}`}>
      <BackgroundArtwork className="home-art" />
      <header className="home-brand"><h1>GoShorty</h1><div className="brand-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div></header>
      <section className="quote-card" aria-label="Start a new quote">
        <p>Get cover from <strong>1 hour to 28 days in an instant.</strong><br/>Enter your vehicle registration to start a quote.</p>
        <h2>Start a new quote</h2>
        <form onSubmit={(e) => { e.preventDefault(); setMessage(reg.trim() ? `Quote for ${reg.trim()} — this step is coming soon.` : "Please enter your vehicle registration."); }}>
          <div className="reg-input"><div className="uk-badge"><UkFlag/><span>UK</span></div><input aria-label="Vehicle registration" value={reg} onChange={(e) => setReg(e.target.value.toUpperCase())} placeholder="ENTER REG" autoCapitalize="characters" autoCorrect="off" spellCheck={false}/></div>
        </form>
      </section>
      <Link className="home-button scan-button" href="/scan">Scan your Plate <CameraIcon/></Link>
      <div className="or-divider" aria-hidden="true"><span/>OR<span/></div>
      <Link className="home-button quote-button" href="/retrieve">Have an existing Quote or Policy?</Link>
      <Link className="home-button sign-in-button" href="/sign-in">Already have an account? Sign in</Link>
      {message && <div className="dialog-overlay" onClick={() => setMessage("")}><div className="dialog" role="dialog" aria-modal="true" aria-label="Coming soon" onClick={(e) => e.stopPropagation()}><p>{message}</p><button type="button" onClick={() => setMessage("")}>OK</button></div></div>}
    </main>
  );
}
