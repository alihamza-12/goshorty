import Image from 'next/image';
import BackgroundArtwork from '@/components/BackgroundArtwork';
import LoadingOverlay from '@/components/LoadingOverlay';

const icons:Record<string,string>={Home:'M3.5 10 12 3l8.5 7v10H4V10zm6 10v-7h5v7',Quotes:'M4 12l1.3-4.8A2 2 0 0 1 7.2 5.7h9.6a2 2 0 0 1 1.9 1.5L20 12M5 12h14a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 5 12z',Policies:'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 16h6',GoShare:'M13.5 2.7A9.5 9.5 0 0 1 19 19M10.5 21.3A9.5 9.5 0 0 1 5 5M7 11h10l.5 3.7H6.5L7 11z',Menu:'M3 6h18M3 12h18M3 18h18'};

export default function AccountLoadingShell({error,onRetry}:{error?:string;onRetry?:()=>void}={}){
 return <main className="ah-shell" aria-busy={!error}><BackgroundArtwork className={`ah-background${error?'':' ah-loading-art'}`}/>
  <div inert className={error?undefined:'ah-loading-content'}><header className="ah-header"><div className="ah-brand"><b className="ah-logo">GoShorty</b><div className="brand-dashes" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div></div><button className="ah-incident-btn" disabled>Log Incident</button></header>
   <h1 className="ah-hello">Hello</h1><p className="ah-weekday" aria-hidden="true">&nbsp;</p>
   <section className="ah-quote-form" aria-label="Quote search preview"><h2>Need a new quote?</h2><div className="ah-reg-input"><span><svg viewBox="0 0 60 40" aria-hidden="true" className="ah-flag"><rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="white" strokeWidth="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="3"/><path d="M30 0v40M0 20h60" stroke="white" strokeWidth="13"/><path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7"/></svg><small>UK</small></span><input aria-label="Vehicle registration" placeholder="ENTER REG" disabled/><button type="button" disabled aria-label="Scan your plate"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4v12H4z"/><circle cx="12" cy="13" r="3"/></svg></button></div></section>
   <div className="ah-banner"><Image src="/account/goshare-photo.jpg" alt="" width={180} height={145} loading="eager" unoptimized/><div>Unlock <b>GoShare</b> and exclusive discounts with your <b>GoShorty</b> account<button type="button" disabled>Complete Account</button></div></div>
   <nav className="ah-nav" aria-label="Account navigation">{['Home','Quotes','Policies','GoShare','Menu'].map(label=><button key={label} disabled className={label==='Home'?'current':''}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[label]}/></svg>{label}</button>)}</nav>
  </div>{error?<section className="page-loading-error"><p role="alert">{error}</p><button type="button" onClick={onRetry}>Try again</button></section>:<LoadingOverlay centered/>}
 </main>
}
