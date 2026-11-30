"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForwardNavigation } from "@/components/AppNavigation";

export default function Scan() {
 const forward=useForwardNavigation();
 const video=useRef<HTMLVideoElement>(null); const stream=useRef<MediaStream|null>(null);
 const [error,setError]=useState(""); const [ready,setReady]=useState(false); const [torch,setTorch]=useState(false); const [supportsTorch,setSupportsTorch]=useState(false); const [photo,setPhoto]=useState("");
 useEffect(()=>{
  let cancelled=false;
  async function start() {
   if(!navigator.mediaDevices?.getUserMedia){setError("Camera access requires a supported browser and a secure connection.");return;}
   try {
    const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
    if(cancelled){media.getTracks().forEach(t=>t.stop());return;}
    stream.current=media; if(video.current){video.current.srcObject=media; await video.current.play();}
    const track=media.getVideoTracks()[0];
    const caps=typeof track?.getCapabilities === "function" ? track.getCapabilities() as MediaTrackCapabilities & {torch?:boolean} : undefined;
    setSupportsTorch(!!caps?.torch);setReady(true);
   } catch {if(!cancelled)setError("Camera access was denied or the camera is unavailable. Allow camera access in your browser settings and try again.");}
  }
  void start(); return ()=>{cancelled=true;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;};
 },[]);
 async function toggleFlash() {
  const track=stream.current?.getVideoTracks()[0];
  if(!track||!supportsTorch){setError("Flash is not supported by this camera or browser.");return;}
  try {await track.applyConstraints({advanced:[{torch:!torch} as MediaTrackConstraintSet]});setTorch(!torch);setError("");}
  catch {setError("Unable to change the camera flash on this device.");}
 }
 function capture(){const v=video.current;if(!v||!v.videoWidth||!v.videoHeight){setError("Camera is not ready yet.");return;}const c=document.createElement("canvas");c.width=v.videoWidth;c.height=v.videoHeight;const ctx=c.getContext("2d");if(!ctx){setError("Unable to capture a photo.");return;}ctx.drawImage(v,0,0);setPhoto(c.toDataURL("image/jpeg",.85));setError("Photo captured. Automatic plate reading is not connected yet.");}
 return <main className={`scan-page${forward ? " scan-enter" : ""}`}>
  <video ref={video} className="scan-camera" autoPlay playsInline muted aria-label="Live camera preview" />
  {photo && (
    // The captured frame is generated locally in the browser.
    // eslint-disable-next-line @next/next/no-img-element
    <img className="scan-camera" src={photo} alt="Captured camera image"/>
  )}
  <div className="scan-shade" aria-hidden="true"/>
  <Link href="/" className="scan-close" aria-label="Close camera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></Link>
  <div className="scan-instructions"><p>Position your license plate in the frame and press the capture button.</p><p>Avoid capturing any text that is not your license plate.</p></div>
  <div className="scan-frame" aria-hidden="true"><i/><i/><i/><i/></div>
  <div className="scan-plate" aria-hidden="true"><div className="scan-plate-uk"><svg viewBox="0 0 60 40"><rect width="60" height="40" fill="#012169"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="white" strokeWidth="8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0 V40 M0 20 H60" stroke="white" strokeWidth="13"/><path d="M30 0 V40 M0 20 H60" stroke="#c8102e" strokeWidth="7"/></svg><span>UK</span></div><span className="scan-plate-dashes">-------</span></div>
  {error && <p className="scan-error" role="status">{error}</p>}
  <div className="scan-controls"><button type="button" className="scan-capture" onClick={()=>photo?(setPhoto(""),setError("")):capture()} disabled={!ready} aria-label={photo?"Retake photo":"Capture photo"}>{photo && <span>↺</span>}</button><button type="button" className="scan-flash" onClick={toggleFlash} aria-label={torch?"Turn flash off":"Turn flash on"} aria-pressed={torch}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 2 4 13h7l-1 9 10-12h-7z"/>{!torch && <path d="M3 3 21 21"/>}</svg></button></div>
 </main>;
}
