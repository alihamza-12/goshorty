/** Startup sequence based on the supplied GoShorty screen recording. */
export default function SplashScreen() {
  return (
    <div className="splash" role="status" aria-label="Loading GoShorty">
      <div className="splash-wordmark" aria-hidden="true">
        <span>GoShorty</span>
        <div className="splash-underline"><i/><i/><i/><i/><i/><i/><i/></div>
      </div>
    </div>
  );
}
