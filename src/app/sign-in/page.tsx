"use client";
import LoadingOverlay from '@/components/LoadingOverlay';
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useNavigationRouter } from "@/components/AppNavigation";
import { Divider, FlowShell } from "@/components/FlowShell";

export default function SignIn() {
  const router=useNavigationRouter();
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false); const [showInvalid,setShowInvalid]=useState(false);
  const okRef=useRef<HTMLButtonElement>(null);
  const requestRef=useRef<AbortController|null>(null);
  useEffect(()=>()=>requestRef.current?.abort(),[]);
  useEffect(()=>{
    if(!showInvalid) return;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const overflow=document.body.style.overflow;document.body.style.overflow="hidden";okRef.current?.focus();
    const onKey=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();setShowInvalid(false)}else if(event.key==="Tab"){event.preventDefault();okRef.current?.focus()}};
    document.addEventListener("keydown",onKey);
    return()=>{document.body.style.overflow=overflow;document.removeEventListener("keydown",onKey);previous?.focus()};
  },[showInvalid]);
  async function signIn(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy)return;setBusy(true);setMessage("");
    const controller=new AbortController();requestRef.current=controller;
    try{
      const response=await fetch("/api/auth/login",{signal:controller.signal,method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password}),cache:"no-store",credentials:"same-origin"});
      if(controller.signal.aborted)return;
      if(response.status===401){setShowInvalid(true);return}
      if(response.status===429){setMessage("Too many attempts. Please try again later.");return}
      if(!response.ok){setMessage("Sign in is temporarily unavailable. Please try again later.");return}
      setPassword("");router.replace("/account");
    }catch{if(!controller.signal.aborted)setMessage("Sign in is temporarily unavailable. Please try again later.")}
    finally{if(requestRef.current===controller)requestRef.current=null;if(!controller.signal.aborted)setBusy(false)}
  }
  const emailOk=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return <FlowShell title="Be on your way" subtitle="Enter your details, or sign in with Apple or Google, below." back="/">
    {busy&&<LoadingOverlay centered/>}
    <form className="flow-card sign-card" onSubmit={signIn} aria-busy={busy}>
      <label className="flow-field">Email<input type="email" placeholder="Enter your email address" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required /></label>
      <label className="flow-field">Password<input type="password" placeholder="Enter your password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required /></label>
      <button className="flow-action" type="submit" disabled={busy || !emailOk || !password.trim()}>Sign In</button>
      <Link className="flow-forgot" href="/forgot-password">Forgot your password?</Link>
      <Divider/>
      <button className="apple-button" type="button" onClick={()=>setMessage("Apple sign in is not connected yet.")}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.05 12.54c.02 2.31 2.03 3.08 2.05 3.09-.02.06-.32 1.13-1.08 2.24-.66.96-1.35 1.91-2.43 1.93-1.06.02-1.4-.63-2.62-.63-1.22 0-1.6.61-2.6.65-1.05.04-1.85-1.03-2.52-1.99-1.37-1.97-2.41-5.58-1-8.03.7-1.22 1.96-1.99 3.32-2.01 1.03-.02 2.01.7 2.62.7.61 0 1.79-.86 3.01-.73.51.02 1.94.21 2.86 1.55-.07.05-1.71 1-1.69 3.23ZM15 6.47c.55-.67.93-1.59.83-2.5-.8.03-1.77.53-2.35 1.2-.52.6-.98 1.56-.86 2.46.89.07 1.8-.45 2.38-1.16Z"/></svg>Sign in with Apple</button>
      <Link className="flow-existing" href="/retrieve?from=signin">Have an existing Quote or Policy <span aria-hidden="true">›</span></Link>
      {message && <p className="flow-message" role="status">{message}</p>}
    </form>
    {showInvalid&&createPortal(<div className="signin-modal-overlay"><section className="signin-modal" role="dialog" aria-modal="true" aria-labelledby="signin-modal-title" aria-describedby="signin-modal-description"><h2 id="signin-modal-title">We couldn’t find your account</h2><p id="signin-modal-description">Please check your email address and password and try again</p><button ref={okRef} type="button" onClick={()=>setShowInvalid(false)}>OK</button></section></div>,document.body)}
  </FlowShell>;
}
