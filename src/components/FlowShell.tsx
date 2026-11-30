import Link from "next/link";
import type { ReactNode } from "react";

export function FlowBackground() {
  return <svg className="flow-art" viewBox="0 0 384 832" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="flow-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="384" y2="0"><stop offset="0" stopColor="#5fe096"/><stop offset=".33" stopColor="#4eb0c4"/><stop offset=".68" stopColor="#3672fa"/><stop offset=".93" stopColor="#c23afc"/></linearGradient></defs><path fill="url(#flow-gradient)" d="M-20 435 L0 420.7 C20 408.3 45 397 76.7 388.3 C100 382 120 376 150 371.7 C185 366 220 363 260 362.7 C310 361.5 350 362 400 364 L400 464 C360 462 310 461 267 461.3 C220 462.5 185 465 150 470.7 C125 475 102 480 83 486.7 C62 494 47 502 36.7 513.3 C26 524 21.7 535 21.7 546.7 C22 558 27 567 36.7 576.7 C48 589 66 598 86.7 604 C120 614 160 618 200 625 C235 632 268 640 300 650 C335 661 362 673 384 685 L400 693 L400 850 L335 850 L343 832 C355 820 366.7 806 366.7 798 C366 793 362 789 350 780 C335 769 313 759 283 750 C255 740 232 731 200 722.7 C165 714 128 710 93 704.7 C68 701 49 697 30 690 C18 685 8 680 0 673.3 L-20 660 Z"/></svg>;
}
export function FlowShell({title, subtitle, back, children}: {title:string; subtitle:string; back:string; children:ReactNode}) {
  return <main className="flow-page"><FlowBackground/><div className="flow-inner"><Link href={back} className="flow-back" aria-label="Go back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 5l-7 7 7 7"/></svg></Link><header className="flow-heading"><h1>{title}</h1><div className="flow-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div><p>{subtitle}</p></header>{children}</div></main>;
}
export function Divider() { return <div className="flow-divider" aria-hidden="true"><span/>OR<span/></div>; }
