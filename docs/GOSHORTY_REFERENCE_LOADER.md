# Reference-style in-app loader

Apply after the previous session-guard and licence-number updates, then rebuild and restart GoShorty. No Cuvva changes or new environment variables are required.

The current requirement supersedes the previous video-matched dark overlay: there is no scrim, shimmer, screen snapshot, or forced loader on ordinary navigation. A small 37px green rotating arc appears on the destination page only while essential page data is pending, and in the policy-selection list while its policy request is pending. It has no background and does not block the page. The requested refresh startup animation remains; if startup completes before its session request, the arc can appear on a plain background. During source-page sign-in or vehicle lookups, the relevant submit button remains disabled until the response; the app does not show the arc there. No policy or account data is exposed before session verification. Reduced-motion users see a stationary arc. After Get Quotes, the illustrated vehicle/driver checking sequence remains in place instead of the spinner.

The existing visual-only quote-checking timer remains a simulation, not a real insurer quote submission. Existing session checks, quote behavior and vehicle lookup are unchanged.

Production build, TypeScript and focused ESLint passed. Synthetic browser tests cover slow page requests, fast local transitions, no overlay or shimmer, disabled submit buttons, errors, reduced motion, startup, abandoned requests, sessions, and the restored illustrated quote checking. No production database, live customer details or provider calls were used.
