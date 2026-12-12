'use client';
export default function QuoteUnavailable({onChangeCar,onChangeCover}:{onChangeCar:()=>void;onChangeCover:()=>void}){
 return <section className="q-no-quotes"><h1>No quotes available</h1>
  <div className="q-no-quotes-card"><div className="q-no-quotes-art" role="img" aria-label="No quote illustration"/><h2>We&apos;re sorry, we couldn’t<br/>generate a quote.</h2><p>But don’t worry, this can sometimes happen based on the car or cover options.</p></div>
  <div className="q-no-quotes-retry"><h2>Want to try again?</h2><button type="button" onClick={onChangeCar}>Try a Different Car</button><button type="button" onClick={onChangeCover}>Change your chosen cover</button></div>
 </section>
}
