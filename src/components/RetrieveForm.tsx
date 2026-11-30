"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Divider, FlowShell } from "@/components/FlowShell";
function validDate(value:string) {
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value); if(!m)return false;
 const d=+m[1], month=+m[2], y=+m[3]; const date=new Date(y,month-1,d);
 return y>=1900 && date.getFullYear()===y && date.getMonth()===month-1 && date.getDate()===d && date<=new Date();
}
function formatDate(value:string) {const n=value.replace(/\D/g,"").slice(0,8); return n.slice(0,2)+(n.length>2?"/"+n.slice(2,4):"")+(n.length>4?"/"+n.slice(4):"");}
export default function Retrieve() {
 const back=useSearchParams().get("from")==="signin"?"/sign-in":"/"; const [surname,setSurname]=useState(""); const [birth,setBirth]=useState(""); const [postcode,setPostcode]=useState(""); const [email,setEmail]=useState(""); const [reference,setReference]=useState(""); const [message,setMessage]=useState("");
 const emailValid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const postcodeValid=/^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i.test(postcode.trim());
 const refValid=/^[A-Za-z0-9][A-Za-z0-9 -]{3,}$/.test(reference.trim());
 const valid=!!surname.trim() && validDate(birth) && postcodeValid && (emailValid||refValid) && (!email.trim()||emailValid) && (!reference.trim()||refValid);
 return <FlowShell title="Retrieve your quote/policy" subtitle="Retrieve your quotes and purchases" back={back}>
 <form className="flow-card retrieve-card" onSubmit={e=>{e.preventDefault();setMessage("Quote retrieval is not connected yet.");}}>
 <label className="flow-field">Surname<input placeholder="Enter your surname" value={surname} onChange={e=>setSurname(e.target.value)} autoComplete="family-name" required/></label>
 <label className="flow-field">Date of Birth<input placeholder="DD/MM/YYYY" inputMode="numeric" value={birth} onChange={e=>setBirth(formatDate(e.target.value))} autoComplete="bday" aria-invalid={birth.length===10&&!validDate(birth)} required/></label>
 <label className="flow-field">Postcode<input placeholder="Enter your postcode" value={postcode} onChange={e=>setPostcode(e.target.value.toUpperCase())} autoComplete="postal-code" aria-invalid={!!postcode&&!postcodeValid} required/></label>
 <p className="flow-instruction">Please enter your <strong>email or quote reference</strong></p>
 <label className="flow-field">Email<input type="email" placeholder="Enter your email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" aria-invalid={!!email&&!emailValid}/></label>
 <Divider/>
 <label className="flow-field">Quote Reference<input placeholder="00000-11111-22222" value={reference} onChange={e=>setReference(e.target.value.toUpperCase())} aria-invalid={!!reference&&!refValid}/></label>
 {birth.length===10&&!validDate(birth)&&<p className="flow-error" role="status">Enter a valid date of birth in DD/MM/YYYY format.</p>}
 {postcode&&!postcodeValid&&<p className="flow-error" role="status">Enter a valid UK postcode.</p>}
 {email&&!emailValid&&<p className="flow-error" role="status">Enter a valid email address.</p>}
 {reference&&!refValid&&<p className="flow-error" role="status">Enter a valid quote reference.</p>}
 <button className="visually-hidden" type="submit" disabled={!valid}>Continue</button>
 </form>
 <button className="flow-action retrieve-continue" type="button" disabled={!valid} onClick={()=>setMessage("Quote retrieval is not connected yet.")}>Continue <span className="circle-arrow" aria-hidden="true">➜</span></button>
 {message && <p className="flow-message" role="status">{message}</p>}
 <Link href="/" className="flow-new-quote">Need cover? Get a new Quote</Link>
 </FlowShell>;
}
