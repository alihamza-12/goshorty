# Reference-style in-app loader

Apply after the previous session-guard and licence-number updates, then rebuild and restart GoShorty. No Cuvva changes or new environment variables are required.

In-app blocking loads now use the reference video's centered green rotating arc over a dark translucent overlay, rather than replaying the startup animation. The current page remains underneath where one is available, including sign-in, vehicle search and policy refresh. After Get Quotes, the original illustrated vehicle/driver checking sequence is shown instead of the spinner. During initial account/quote data loading there is no previously loaded page to display, so only the non-sensitive background is shown. The initial app-opening animation remains separate and unchanged. Reduced-motion users see a stationary arc. While the loader is shown, background controls are inert; they are restored after completion or an error.

The existing visual-only quote-checking timer remains a simulation, not a real insurer quote submission. Existing session checks, quote behavior and vehicle lookup are unchanged.

Production build, TypeScript and focused ESLint passed. Browser tests used synthetic data and intercepted requests to check the loader's position, colour, screen dimming, background interaction, restoration after failure, reduced motion, startup separation and the restored illustrated quote checking. Existing signed-in/guest quote, session, startup and licence-input regression tests also passed. No production database, live customer details or provider calls were used.
