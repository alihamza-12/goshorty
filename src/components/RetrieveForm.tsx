"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import LoadingOverlay from "@/components/LoadingOverlay";
import { useNavigationRouter } from "@/components/AppNavigation";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Divider, FlowShell } from "@/components/FlowShell";
function validDate(value:string) {
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value); if(!m)return false;
 const d=+m[1], month=+m[2], y=+m[3]; const date=new Date(y,month-1,d);
 return y>=1900 && date.getFullYear()===y && date.getMonth()===month-1 && date.getDate()===d && date<=new Date();
}
function formatReference(value:string){const n=value.replace(/\D/g,"").slice(0,15);return [n.slice(0,5),n.slice(5,10),n.slice(10,15)].filter(Boolean).join("-")}
function formatDate(value:string) {const n=value.replace(/\D/g,"").slice(0,8); return n.slice(0,2)+(n.length>2?"/"+n.slice(2,4):"")+(n.length>4?"/"+n.slice(4):"");}
const RETRIEVAL_ERRORS=[
 {title:"Retrieval Error",text:"There has been an issue finding your quotes and/or policies. Try again or email us at: info@goshorty.co.uk.",choice:true},
 {title:"Error",text:"There has been an issue finding your quotes and/or policies. Please try again or email us at: info@goshorty.co.uk.",choice:false},
];
export default function Retrieve() {
 const router=useNavigationRouter(); const [busy,setBusy]=useState(false); const [failure,setFailure]=useState<number|null>(null); const requestRef=useRef<AbortController|null>(null); const primaryRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>()=>requestRef.current?.abort(),[]);
 useEffect(()=>{
  if(failure===null)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null; const overflow=document.body.style.overflow; document.body.style.overflow="hidden"; primaryRef.current?.focus();
  const onKey=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();setFailure(null)}};
  document.addEventListener("keydown",onKey);
  return()=>{document.body.style.overflow=overflow;document.removeEventListener("keydown",onKey);previous?.focus()};
 },[failure]);
 const back=useSearchParams().get("from")==="signin"?"/sign-in":"/"; const [surname,setSurname]=useState(""); const [birth,setBirth]=useState(""); const [postcode,setPostcode]=useState(""); const [email,setEmail]=useState(""); const [reference,setReference]=useState(""); const [message,setMessage]=useState("");
 const emailValid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const postcodeValid=/^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i.test(postcode.trim());
 const refValid=/^\d{5}-\d{5}-\d{5}$/.test(reference);
 const [refTouched,setRefTouched]=useState(false);
 // Format hints stay visible. A full quote reference is enough on its own; an email needs surname, date of birth and postcode too.
 const detailsFilled=!!surname.trim() && birth.length===10 && !!postcode.trim();
 const valid=!busy && (refValid || (detailsFilled && !!email.trim()));
 async function retrieve(){
  if(!valid||busy)return; setBusy(true); setMessage(""); setFailure(null);
  const controller=new AbortController(); requestRef.current=controller;
  try{
   const [d,m,y]=birth.split("/");
   const response=await fetch("/api/auth/retrieve",{signal:controller.signal,method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(detailsFilled?{surname:surname.trim(),dateOfBirth:`${y}-${m}-${d}`,postcode:postcode.trim(),email:email.trim(),reference:refValid?reference:""}:{reference}),cache:"no-store",credentials:"same-origin"});
   if(controller.signal.aborted)return;
   if(!response.ok)throw new Error("not found");
   try{window.sessionStorage.setItem("goshorty:open-screen","policies")}catch{}
   router.replace("/account");
  }catch{
   if(controller.signal.aborted)return;
   setBusy(false); setFailure(Math.floor(Math.random()*RETRIEVAL_ERRORS.length));
  }finally{if(requestRef.current===controller)requestRef.current=null}
 }
 const dialog=failure===null?null:RETRIEVAL_ERRORS[failure];
 return <FlowShell title="Retrieve your quote/policy" subtitle="Retrieve your quotes and purchases" back={back}>
 <form className="flow-card retrieve-card" onSubmit={e=>{e.preventDefault();void retrieve()}} aria-busy={busy}>
 <label className="flow-field">Surname<input placeholder="Enter your surname" value={surname} onChange={e=>setSurname(e.target.value)} autoComplete="family-name" required/></label>
 <label className="flow-field">Date of Birth<input placeholder="DD/MM/YYYY" inputMode="numeric" value={birth} onChange={e=>setBirth(formatDate(e.target.value))} autoComplete="bday" aria-invalid={birth.length===10&&!validDate(birth)} required/></label>
 <label className="flow-field">Postcode<input placeholder="Enter your postcode" value={postcode} onChange={e=>setPostcode(e.target.value.toUpperCase())} autoComplete="postal-code" aria-invalid={!!postcode&&!postcodeValid} required/></label>
 <p className="flow-instruction">Please enter your <strong>email or quote reference</strong></p>
 <label className="flow-field">Email<input type="email" placeholder="Enter your email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" aria-invalid={!!email&&!emailValid}/></label>
 <Divider/>
 <label className="flow-field">Quote Reference<input placeholder="00000-11111-22222" value={reference} onChange={e=>setReference(formatReference(e.target.value))} onBlur={()=>setRefTouched(true)} inputMode="numeric" autoComplete="off" maxLength={17} aria-invalid={refTouched&&!!reference&&!refValid}/></label>
 {birth.length===10&&!validDate(birth)&&<p className="flow-error" role="status">Enter a valid date of birth in DD/MM/YYYY format.</p>}
 {postcode&&!postcodeValid&&<p className="flow-error" role="status">Enter a valid UK postcode.</p>}
 {email&&!emailValid&&<p className="flow-error" role="status">Enter a valid email address.</p>}
 {refTouched&&reference&&!refValid&&<p className="flow-error" role="status">Enter a valid quote reference.</p>}
 <button className="visually-hidden" type="submit" disabled={!valid}>Continue</button>
 </form>
 <button className="flow-action retrieve-continue" type="button" disabled={!valid} onClick={()=>void retrieve()}>Continue <span className="circle-arrow" aria-hidden="true">➜</span></button>
 {busy&&<><div className="retrieve-dim" aria-hidden="true"/><LoadingOverlay centered/></>}
 {message && <p className="flow-message" role="status">{message}</p>}
 <Link href="/" className="flow-new-quote">Need cover? Get a new Quote</Link>
 {dialog&&createPortal(<div className="signin-modal-overlay"><section className="signin-modal" role="alertdialog" aria-modal="true" aria-labelledby="retrieve-error-title" aria-describedby="retrieve-error-text"><h2 id="retrieve-error-title">{dialog.title}</h2><p id="retrieve-error-text">{dialog.text}</p>
 {dialog.choice?<><button ref={primaryRef} type="button" onClick={()=>setFailure(null)}>Update Details</button><button type="button" className="signin-modal-outline" onClick={()=>router.push("/")}>Get a new Quote</button></>:<button ref={primaryRef} type="button" onClick={()=>setFailure(null)}>OK</button>}
 </section></div>,document.body)}
 </FlowShell>;
}
