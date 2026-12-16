# Reference-style in-app loader

Apply after the previous session-guard and licence-number updates, then rebuild and restart GoShorty. No Cuvva changes or new environment variables are required.

Blocking loads use a centered green rotating arc over a neutral shimmer placeholder. The spinner layer is transparent; the placeholder masks the prior screen and its S artwork until the load finishes. After Get Quotes, the original illustrated vehicle/driver checking sequence is shown instead of the spinner. The initial startup animation moves smoothly to the real page or to the shimmer if data or JavaScript is still loading. Reduced-motion users see a stationary arc and a non-animated placeholder. While the loader is shown, background controls are inert; they are restored after completion or an error.

The existing visual-only quote-checking timer remains a simulation, not a real insurer quote submission. Existing session checks, quote behavior and vehicle lookup are unchanged.

Production build, TypeScript and focused ESLint passed. Browser tests used synthetic data and intercepted requests to check the loader's position, colour, shimmer masking, background interaction, restoration after failure, reduced motion, startup separation and the restored illustrated quote checking. Existing signed-in/guest quote, session, startup and licence-input regression tests also passed. No production database, live customer details or provider calls were used.
