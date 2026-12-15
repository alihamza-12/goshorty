# GoShorty logged-in home, first part

## Scope

Successful GoShorty customer login now opens `/account`. Its same-origin, authenticated `/api/customer/home` route obtains the identity from the server-side session, reads only that customer's `project:goshorty` policies and `goshorty_loyalty` balance, and returns a limited view of matching vehicles. It never accepts a customer ID from the browser. Responses are private/no-store; session validation checks customer status, expiry and authentication version. No Cuvva frontend or existing Cuvva policy logic was modified. The shared backend has one new GoShorty-only loyalty route.

Active and upcoming policies use the London GMT/BST logic consistent with the earlier GoShorty lifecycle update, including its end-minute rule. The displayed timer recalculates from the current clock every second rather than decrementing a counter, so it catches up after sleep. This depends on an accurate device clock. Customer data is re-fetched on return to the app and once per minute; connectivity errors show a stale-data warning. Expired policy records are used as the screenshot's “Most recent quote” **by the user's instruction**: the project does not have a separate quote collection. Policies already removed by the retention job cannot be shown in this screen or incident picker.

## Loyalty balance API

GoShorty loyalty balances live in the separate `goshorty_loyalty` collection, keyed by GoShorty customer ID. No balance is invented: when no record exists, the points card is hidden. It is shown in the active/upcoming view when a balance exists. No automatic points earning, redemption or transaction ledger has been added.

A signed-in, authorized Cuvva **Super Admin who created the GoShorty customer** can set the total using `PUT /api/goshorty-loyalty/<customerId>` with `Content-Type: application/json` and a body containing only `{"points": 200}`. The number must be an integer from 0 to 1,000,000,000. This **sets/replaces** the total, it does not increment it. The existing admin `accessToken` cookie is required. Unauthorized roles, another creator's customer and Cuvva customers are rejected. No customer-facing write endpoint exists; customers cannot set their own points. Protect admin credentials and use the normal trusted admin/API environment. The API does not create an admin UI.

## Incident screens and known limits

The screenshots' help panel, `tel:999` link, incident form, date picker and one-at-a-time policy selection are provided. The link asks the device/browser to handle an emergency call; the web app does not place calls on its own. On-screen form contents are **not saved**. As requested, the unseen “Continue” and “Add External Party” steps are not implemented, and their buttons say so; no incident or claim is submitted. The notice explicitly states this form is not saved yet.

The lower navigation tabs, Documents, Buy/Buy Again, policy information, sharing and Complete Account are visible placeholders and explicitly report that those features are not connected. No false purchase, document delivery, claim, insurer notification, account update or emergency call is simulated. The quote-entry registration input uses the existing vehicle lookup and quote flow. Points are not generated automatically. No fabricated policy, price, quote, name or balance is used when the database has no data.

The GoShare promotional photograph and Toyota mark were cropped from the user's supplied reference images; other makes use the existing Ford mark or a text fallback. No new externally hosted images or third-party fonts are requested.

## Tests and deployment

- GoShorty production build, TypeScript and focused ESLint pass; existing 26 vehicle-lookup tests and Cuvva backend test suite pass.
- Isolated MongoDB tests cover session ownership, exclusion of other users/Cuvva data and sensitive fields, revoked sessions, points permission/ownership and numeric validation.
- A loopback-only browser test with fabricated responses covers 320/390 px widths, active-to-expired transition with the device timezone set to Asia/Karachi, incident selection, date picker, and login redirect. A second isolated end-to-end test uses real login, cookies, a disposable MongoDB and fabricated users/policies/balances. No real customer database, real email, live server or physical phone was tested.
- Browser tests require Playwright and a Chromium binary; these are not added as production dependencies. Some deployment-specific fonts, device dialer/calendar appearance and installed-PWA behavior can differ. The full design cannot be guaranteed pixel-identical on all devices.

This incremental ZIP assumes the prior `GoShorty-final-policy-and-vehicle-history-update.zip` was already applied, as the user reported. Copy only included files into matching project paths, retaining all existing `.env` and data. Restart the backend for the loyalty route and rebuild/restart GoShorty for the new account screen. The existing backend GitHub workflow may deploy on push to `main` and rewrites `.env` without listing GoShorty mail settings: review it before deployment to avoid disrupting email. No production credentials are included.
