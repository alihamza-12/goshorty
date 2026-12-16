# GoShorty session guard and loaders

Apply this incremental update after the prior signed-in home, quote/prefill, startup, and quote-logo updates. Preserve the existing environment, then build and restart GoShorty. This does not alter Cuvva.

## Authentication and sign-out

GoShorty uses an eight-hour, server-stored session referenced by the `goshorty_session` HttpOnly, SameSite=Lax cookie (Secure in production), not local-storage access or refresh tokens. Each customer endpoint checks the cookie and server-side session/user status; deleting localStorage/sessionStorage alone does not invalidate a valid cookie. Inspect Application > Cookies in DevTools. Do not expose the HttpOnly cookie to JavaScript or move it to local storage.

The account and account quote screens now recheck the session on navigation, foreground/focus and approximately every five seconds while visible. A missing, expired, revoked, invalid or different-user session returns the user to the public home, and current account-specific in-memory and session-storage quote drafts/fallbacks are cleared in that tab. The visible-tab interval may be delayed by browser scheduling; a background tab is checked when brought forward. The server still validates each protected request independently, regardless of the interval. A network/server error is not treated as proof of logout: account content is hidden and a retry is offered until verification succeeds or the server returns 401.

Menu > Sign out revokes the current session on the server, clears its cookie and returns to the public home. Other tabs are redirected on their next session check. Browser Back, reload and account quote URLs do not grant access without a session. Account-originated quote URLs include a routing hint (`?account=1`) so a reload after cookie removal returns to public home; this hint is not a credential and never authorizes any API. If the user manually deletes the cookie, the browser cannot also revoke the now-unavailable server token; that unused session naturally expires (unless revoked server-side).

Customer-specific APIs continue to require a server-validated session. The signed-in UI marks vehicle lookup and quote-logo calls as account requests, which are also server-validated; 401 responses return the user home. The existing anonymous vehicle lookup and logo paths remain public for the existing guest quote flow, so they cannot be described as authentication-only endpoints. Request headers and client state are never relied on to authorize customer data. Production still needs the previously documented shared edge/WAF rate limits for public lookups and login.

The spinner is used for in-app loading during sign-in, vehicle search, account policy refresh and quote initialization. The initial startup animation remains separate. After Get Quotes the original illustrated checking UI is shown instead of a spinner. The quote checking stage remains the existing visual-only simulation, not a real insurer quote submission or data verification. Logo refreshes remain background operations. Reduced-motion behavior from the startup component remains in effect.

## Checks

Build, TypeScript and focused ESLint passed. Isolated browser/database tests covered a real test login; cleared local/session storage with a valid HttpOnly cookie; cookie removal, expiry, replay after revocation, sign-out and another tab; anonymous customer APIs, signed-in lookup/logo, guest lookup, temporary session-service errors, quote reload after cookie removal, quote loader, recent vehicles, quote prefill and signed-in/guest navigation. Existing vehicle-lookup tests and the targeted logo/profile tests passed. No real customer data, live vehicle provider, email or production database was used.
