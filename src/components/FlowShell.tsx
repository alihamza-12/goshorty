"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import BackgroundArtwork from "@/components/BackgroundArtwork";
import { useForwardNavigation } from "@/components/AppNavigation";

export function FlowBackground() {
  return <BackgroundArtwork className="flow-art" />;
}
export function FlowShell({title, subtitle, back, children}: {title:string; subtitle:string; back:string; children:ReactNode}) {
  const forward = useForwardNavigation();
  return <main className="flow-page"><FlowBackground/><div className={`flow-inner${forward ? " flow-enter" : ""}`}><Link href={back} className="flow-back" aria-label="Go back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 5l-7 7 7 7"/></svg></Link><header className="flow-heading"><h1>{title}</h1><div className="flow-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div><p>{subtitle}</p></header>{children}</div></main>;
}
export function Divider() { return <div className="flow-divider" aria-hidden="true"><span/>OR<span/></div>; }
