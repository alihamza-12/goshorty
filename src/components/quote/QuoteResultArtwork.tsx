/** Checking/result background follows the taller S-curve in the quote reference. */
export default function QuoteResultArtwork(){
 return <svg className="q-art q-result-art" viewBox="0 0 384 832" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="quote-result-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="384" y2="0"><stop offset="0" stopColor="#5fe096"/><stop offset=".33" stopColor="#4eb0c4"/><stop offset=".68" stopColor="#3672fa"/><stop offset=".93" stopColor="#c23afc"/></linearGradient></defs>
  <path fill="url(#quote-result-gradient)" d="M-20 241 C58 185 166 157 400 166 L400 266 C210 256 22 272 22 350 C22 400 116 403 200 425 C280 442 356 462 400 485 L400 718 C382 770 190 820 -20 793 L-20 692 C160 710 321 677 365 630 C383 611 383 598 360 581 C326 556 270 543 200 527 C120 510 25 490 -20 477 Z"/>
 </svg>;
}
