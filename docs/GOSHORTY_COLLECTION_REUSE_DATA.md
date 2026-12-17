# Reuse loaded policy data

Apply these replacement files over the previously installed Quotes and Policies pages update, preserving project paths. Rebuild and restart the app; no backend or configuration changes are needed.

The signed-in account's last successful policy list is reused immediately when opening Quotes or Policies, including a successfully loaded empty list. Returning to these tabs no longer shows a blocking spinner just because a refresh is running. The app still requests fresh authenticated policy data in the background on entry; when it arrives the list updates. If a background request fails, the existing data remains visible with a retry notice. A full blocking loader is reserved for the initial account data load or a genuinely unavailable list. The existing 401 session handling and cancellation on leaving a screen remain in place.

The reused list is in account-screen memory, not persistent browser storage; a full reload fetches data again, and data is not shared between accounts. Quotes cards continue to represent the existing policy API, not a separate quotes-list API. Existing quote-checking, loyalty and policy sorting are unchanged.

Validated with production build, TypeScript, lint and browser tests using synthetic delayed responses, already-loaded and empty lists, background success/failure/retry, session expiry, navigation and prior page/loyalty/licence regressions. Isolated temporary MongoDB tests verified authenticated policy access and session handling; no real customer or provider calls were made.
