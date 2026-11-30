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
    <main className="home-screen home-fade">
      <svg className="home-art" viewBox="0 0 740 1600" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="home-gradient" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6be1a5"/><stop offset=".38" stopColor="#54b9c5"/><stop offset=".68" stopColor="#4b8cfa"/><stop offset="1" stopColor="#ca35fa"/></linearGradient></defs>
        <path fill="url(#home-gradient)" d="M-30 805 C170 692 428 667 770 696 L770 888 C499 868 257 870 119 951 C43 995 20 1042 69 1095 C130 1164 247 1177 405 1210 C606 1250 729 1306 770 1342 L770 1620 L631 1620 C735 1510 713 1454 588 1411 C451 1364 314 1359 179 1327 C52 1299 -32 1263 -54 1215 C-108 1102 -39 988 -30 805Z"/>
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
