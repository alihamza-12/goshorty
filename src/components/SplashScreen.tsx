/** Startup sequence based on the supplied GoShorty screen recording. */
export default function SplashScreen() {
  return (
    <div className="splash" role="status" aria-label="Loading GoShorty">
      <svg className="splash-lines" viewBox="0 0 384 832" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="splash-gradient" gradientUnits="userSpaceOnUse" x1="53" y1="0" x2="384" y2="0">
            <stop offset="0" stopColor="#50c8aa"/><stop offset=".49" stopColor="#378cfa"/><stop offset="1" stopColor="#b468f8"/>
          </linearGradient>
        </defs>
        <path stroke="url(#splash-gradient)" d="M430.8 -7.1 C292.8 26.6 82.7 81.3 80.7 198 C81.1 277.2 186.1 286.3 261 303.8 C350.2 319.9 416.8 346.8 414.6 411.3 C415.3 475.7 338.1 520.2 249.1 548.3 C167.7 575.5 79.7 591 -29.5 604.6"/>
      </svg>
      <div className="splash-wordmark" aria-hidden="true">
        <div className="splash-name">{Array.from("GoShorty", (letter, i) => <b key={i}>{letter}</b>)}</div>
        <div className="splash-underline"><i/><i/><i/><i/><i/><i/><i/></div>
      </div>
    </div>
  );
}
