"use client";

import { useState } from "react";

function UkFlag() {
  return <svg viewBox="0 0 60 40" aria-hidden="true" className="uk-flag"><rect width="60" height="40" fill="#012169"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="white" strokeWidth="8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0 V40 M0 20 H60" stroke="white" strokeWidth="13"/><path d="M30 0 V40 M0 20 H60" stroke="#c8102e" strokeWidth="7"/></svg>;
}

function CameraIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="camera-icon"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>;
}

export default function HomeScreen() {
  const [reg, setReg] = useState("");
  const [message, setMessage] = useState("");
  return (
    <main className="home-screen">
      <svg className="home-art" viewBox="0 0 384 832" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="home-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="384" y2="0">
            <stop offset="0" stopColor="#5fe096"/><stop offset=".33" stopColor="#4eb0c4"/><stop offset=".68" stopColor="#3672fa"/><stop offset=".93" stopColor="#c23afc"/>
          </linearGradient>
        </defs>
        <path fill="url(#home-gradient)" d="M-20 435 L0 420.7 C20 408.3 45 397 76.7 388.3 C100 382 120 376 150 371.7 C185 366 220 363 260 362.7 C310 361.5 350 362 400 364 L400 464 C360 462 310 461 267 461.3 C220 462.5 185 465 150 470.7 C125 475 102 480 83 486.7 C62 494 47 502 36.7 513.3 C26 524 21.7 535 21.7 546.7 C22 558 27 567 36.7 576.7 C48 589 66 598 86.7 604 C120 614 160 618 200 625 C235 632 268 640 300 650 C335 661 362 673 384 685 L400 693 L400 850 L335 850 L343 832 C355 820 366.7 806 366.7 798 C366 793 362 789 350 780 C335 769 313 759 283 750 C255 740 232 731 200 722.7 C165 714 128 710 93 704.7 C68 701 49 697 30 690 C18 685 8 680 0 673.3 L-20 660 Z"/>
      </svg>
      <header className="home-brand"><h1>GoShorty</h1><div className="brand-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div></header>
      <section className="quote-card" aria-label="Start a new quote">
        <p>Get cover from <strong>1 hour to 28 days in an instant.</strong><br/>Enter your vehicle registration to start a quote.</p>
        <h2>Start a new quote</h2>
        <form onSubmit={(e) => { e.preventDefault(); setMessage(reg.trim() ? `Quote for ${reg.trim()} — this step is coming soon.` : "Please enter your vehicle registration."); }}>
          <div className="reg-input"><div className="uk-badge"><UkFlag/><span>UK</span></div><input aria-label="Vehicle registration" value={reg} onChange={(e) => setReg(e.target.value.toUpperCase())} placeholder="ENTER REG" autoCapitalize="characters" autoCorrect="off" spellCheck={false}/></div>
        </form>
      </section>
      <button className="home-button scan-button" type="button" onClick={() => setMessage("Plate scanning will be available in a later step.")}>Scan your Plate <CameraIcon/></button>
      <div className="or-divider" aria-hidden="true"><span/>OR<span/></div>
      <button className="home-button quote-button" type="button" onClick={() => setMessage("Existing quotes and policies will be available in a later step.")}>Have an existing Quote or Policy?</button>
      <button className="home-button sign-in-button" type="button" onClick={() => setMessage("Sign in will be available in a later step.")}>Already have an account? Sign in</button>
      {message && <div className="dialog-overlay" onClick={() => setMessage("")}><div className="dialog" role="dialog" aria-modal="true" aria-label="Coming soon" onClick={(e) => e.stopPropagation()}><p>{message}</p><button type="button" onClick={() => setMessage("")}>OK</button></div></div>}
    </main>
  );
}
