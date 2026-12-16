# Reference-style in-app loader

Apply after the previous session-guard and licence-number updates, then rebuild and restart GoShorty. No Cuvva changes or new environment variables are required.

Blocking loads show the centered green arc over the previous page, with a dark translucent overlay. The page is inert and scrolling is disabled until loading completes. Navigation holds a temporary inert copy of the previous screen while the destination loads; password values are not copied, and the copy is immediately removed on session loss. Full document startup has no previous page to show, so the original startup animation is followed by the arc on a plain background if loading continues. There is no shimmer. Reduced-motion users see a stationary arc. After Get Quotes, the illustrated vehicle/driver checking sequence remains in place instead of the spinner.

The existing visual-only quote-checking timer remains a simulation, not a real insurer quote submission. Existing session checks, quote behavior and vehicle lookup are unchanged.

Production build, TypeScript and focused ESLint passed. Browser tests used synthetic data and intercepted requests to check the loader's position, colour, previous-screen retention and dimming, background interaction, restoration after failure, reduced motion, startup separation and the restored illustrated quote checking. Existing signed-in/guest quote, session, startup and licence-input regression tests also passed. No production database, live customer details or provider calls were used.
