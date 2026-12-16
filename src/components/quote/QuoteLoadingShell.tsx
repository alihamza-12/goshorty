import BackgroundArtwork from '@/components/BackgroundArtwork';
import LoadingOverlay from '@/components/LoadingOverlay';

export default function QuoteLoadingShell({error,onRetry}:{error?:string;onRetry?:()=>void}={}){
 return <main className="q-page" aria-busy={!error}>
  <BackgroundArtwork className="q-art"/>
  <div className="q-wrap" inert>
   <header className="q-header"><button type="button" className="q-back" aria-label="Go back" disabled>←</button><div className="q-progress" aria-label="Step 1">{Array.from({length:7},(_,i)=><i key={i} className={i===0?'active':''}/>)}</div></header>
   <div className="q-content"><h1>Get your quote</h1><p className="q-subtitle">Select your vehicle and reason for cover.</p>
    <section className="q-white q-vehicle" aria-label="Vehicle details"><div className="q-plate"><div className="q-uk"><small>UK</small></div><strong/></div><div className="q-vehicle-detail"/><button type="button" className="q-outline" disabled>Change Vehicle</button></section>
    <section className="q-white q-form">{['Vehicle Value','Reason for Cover','Vehicle Usage','Vehicle Owner'].map(label=><div className="q-field" key={label}><label>{label}</label><button type="button" className="q-select" disabled><span/><span>⌄</span></button></div>)}</section>
   </div><div className="q-bottom"><button className="q-action" disabled>Continue <span className="q-arrow" aria-hidden="true">➜</span></button></div>
  </div>{error?<section className="page-loading-error"><p role="alert">{error}</p><button type="button" onClick={onRetry}>Try again</button></section>:<LoadingOverlay centered/>}
 </main>
}
