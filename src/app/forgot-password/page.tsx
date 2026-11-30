"use client";
import { useState } from "react";
import { FlowShell } from "@/components/FlowShell";
export default function ForgotPassword() {
 const [email,setEmail]=useState(""); const [message,setMessage]=useState(""); const valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 return <FlowShell title="Forgot your password?" subtitle="Reset your password here" back="/sign-in"><form className="flow-card reset-card" onSubmit={e=>{e.preventDefault();setMessage("Password reset is not connected yet.");}}><label className="flow-field">Email<input type="email" placeholder="Enter your email address" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label><button className="flow-action" type="submit" disabled={!valid}>Reset Password</button>{message && <p className="flow-message" role="status">{message}</p>}</form></FlowShell>;
}
