export default function LoadingPlaceholder(){
 return <>
  <div className="loading-shimmer" aria-hidden="true"><div className="loading-shimmer-layout">
   <div className="loading-shimmer-bar loading-shimmer-title"/><div className="loading-shimmer-bar loading-shimmer-subtitle"/>
   <div className="loading-shimmer-card"><div className="loading-shimmer-bar loading-shimmer-short"/><div className="loading-shimmer-bar loading-shimmer-wide"/><div className="loading-shimmer-bar loading-shimmer-field"/></div>
   <div className="loading-shimmer-card loading-shimmer-secondary"><div className="loading-shimmer-bar loading-shimmer-short"/><div className="loading-shimmer-bar loading-shimmer-wide"/></div>
   <div className="loading-shimmer-bar loading-shimmer-button"/>
  </div></div>
  <span className="loading-overlay-spinner" aria-hidden="true"/>
 </>;
}
