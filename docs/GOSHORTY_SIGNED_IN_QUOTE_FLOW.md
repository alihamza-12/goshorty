# Signed-in quote return, recent vehicles and prefill

## Applying this update

This is an incremental overlay for `goshorty/`. Apply it after the earlier policy lifecycle, signed-in home, manufacturer-logo and startup/policy-refresh updates. Preserve your `.env` files and any independent local changes; rebuild and restart the GoShorty Next.js application. No Cuvva backend files, email templates or RegCheck implementation are changed. The GoShorty app must connect to the same intended MongoDB database as the existing GoShorty customer/policy service.

## Behavior

* A signed-in customer who searches for a registration on the account home proceeds through the existing RegCheck-backed quote flow. On the first quote screen, **Go back** returns directly to `/account`. Signed-out customers still return to the original signed-out `/` home. The quote-unavailable “Try a Different Car” destination follows the same distinction. Existing quote stages and validation are otherwise unchanged.
* A successful signed-in lookup records the vehicle reference in the customer's `goshorty_recent_vehicles` document. `GET /api/customer/home` includes only that customer's recent vehicles, while `GET /api/customer/recent-vehicles` supplies their quote-screen recent list. Up to 20 distinct references are retained most-recent-first, updated atomically. The account home combines them with the current most-recent policy vehicle, renders the reference-style horizontally scrolling preview, and reuses the existing make logos. A click runs the existing vehicle lookup again. The new collection contains customer/vehicle references; existing Cuvva `vehicles` documents, policies, emails, and vehicle-lookup rules are not modified.
* `POST /api/customer/recent-vehicles` accepts only a registration, checks the same-origin request and the active customer session, resolves an existing vehicle record, and writes only the authenticated customer's list. It does not accept a customer ID from the browser. Ambiguous database matches or missing registrations do not create history; searching a previously recorded vehicle moves it to the front of the stored list. If recording fails, quote navigation still works, a same-tab account-scoped fallback retains the searched vehicle, and the account home displays a warning that it was not saved to the account. If the session has expired, the user is redirected to sign-in rather than associating a search with another account. Deleted vehicles are omitted from the database-backed history; a same-tab fallback may remain until that tab closes.
* The signed-in quote fetches `/api/customer/quote-profile` from the current validated session. It returns only needed profile fields, with no-store headers: name, birth date, email, phone, address and the stored driving-licence number. Passwords, tokens, payment data and unrelated customer fields are never returned. The driver and cover forms prefill fields that actually exist; the user can edit them. Email and confirmation both use the saved email. Full names fall back to splitting the saved full name if first/last name fields are missing. A licence number is prefilled only when it passes the existing GB or NI format check; the form's existing checks do not verify a licence's authenticity. Title, occupation, licence duration and other answers without stored source data remain blank or retain existing form defaults. No values are fabricated.
* Account drafts are scoped to the authenticated customer. To avoid mixing users, signed-in drafts do not read the signed-out draft or another account's draft. Account driver/contact fields and edits live in page JavaScript memory, not sessionStorage/localStorage. Only vehicle and vehicle-answer draft data are stored in sessionStorage for the account. Recently searched vehicle fallback data are scoped to the account in that tab's sessionStorage. A browser reload loses unsaved sensitive edits and reloads the stored profile; no profile or quote edits are written back to the customer record. Signed-out storage behavior is unchanged.
* No live insurance quote or purchase is introduced. The existing quote-unavailable flow remains as before. Verify all prefilled information against the customer's current details and licence; the stored record may be incomplete or out of date.

## Tests

From `goshorty/`, install project dependencies and make a disposable MongoDB binary available. Browser tests additionally require Playwright and Chromium installed separately (`npm install --no-save --no-package-lock playwright` and `npx playwright install chromium`; some systems also require `npx playwright install-deps chromium`). Playwright is not added to the production package metadata.

```sh
npx next typegen && npx tsc --noEmit
npx eslint src/components/quote/storage.ts src/components/quote/customerPrefill.ts src/components/quote/QuoteFlow.tsx src/components/quote/CoverDetails.tsx src/components/account/AccountHome.tsx src/lib/customer src/app/api/customer
npm run build
node --conditions=react-server --import tsx --test tests/goshorty-quote-profile-recent.test.ts tests/goshortyHomeData.integration.test.ts tests/goshorty-vehicle-logos.test.ts tests/quote-cover-options.test.ts tests/quote-driver-validation.test.ts tests/quote-licence-options.test.ts
npm run test:vehicle-lookup
node tests/goshorty-account-quote-e2e.mjs
node tests/goshorty-startup-policy-ui.mjs
node tests/goshorty-account-ui.mjs
node tests/goshorty-vehicle-logos-ui.mjs
node tests/goshorty-account-e2e.mjs
```

The end-to-end tests start loopback-only Next servers and disposable MongoDB, using fake users, registrations, policies and provider responses. They cover signed-in and signed-out return, successful and failed history writes, an independent tab, two-account isolation, DB-backed prefill, absence of profile details from account sessionStorage, revoked sessions, bounded concurrent history writes and existing quote/lookup validation. No production database, real provider credentials, live customer data, or email is used.
