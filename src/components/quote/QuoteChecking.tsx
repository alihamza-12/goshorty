'use client';
import {useEffect,useState} from 'react';

/** Visual-only sequence. This component never submits a quote or checks data. */
export default function QuoteChecking({onDone}:{onDone:()=>void}){
 const [driver,setDriver]=useState(false);
 useEffect(()=>{const driverTimer=window.setTimeout(()=>setDriver(true),4600);const resultTimer=window.setTimeout(onDone,5900);return()=>{window.clearTimeout(driverTimer);window.clearTimeout(resultTimer)}},[onDone]);
 return <section className="q-vehicle-check" aria-labelledby="vehicle-check-title">
  <div className="q-check-center">
   {driver?<div className="q-driver-animation" aria-hidden="true"><div className="q-driver-ring q-driver-ring-outer"/><div className="q-driver-ring q-driver-ring-inner"/><div className="q-driver-portrait"/></div>:<div className="q-vehicle-animation" aria-hidden="true"><div className="q-vehicle-art"/><div className="q-scan-bar"/></div>}
   <h1 id="vehicle-check-title">{driver?'Checking Driver Details':'Checking Vehicle Information'}</h1>
  </div>
 </section>
}
