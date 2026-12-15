# Account startup, policy selection and mobile UI update

## Apply and restart

This is an incremental overlay for `goshorty/`, assuming the previously delivered GoShorty policy lifecycle, signed-in home and manufacturer-logo updates have all been applied. Overlay the included files; do not delete project folders or environment files. Rebuild/restart the Next.js application. There are no Cuvva backend changes. As always, review files before applying and back up local modifications to the same files.

## Behavior

* Opening the PWA's existing `/` start URL shows the branded startup animation, calls the existing session API, and waits at least about 2.1 seconds on a fresh launch. A valid session routes directly to `/account`; an absent or expired session shows the original signed-out home. A session-service failure displays a retry message rather than falsely claiming that the user is signed out. The existing session lifetime remains eight hours; this change does not extend authentication or bypass revocation. A direct `/account` load uses the branded loader while the home data is fetched. Reduced-motion preference is respected.
* On login, the existing `GET /api/customer/home` fetches only the signed-in customer's GoShorty policies and points. Opening **Select a policy** additionally calls `GET /api/customer/policies` with that session and refreshes the list, including retained active, upcoming, expired and cancelled GoShorty policies assigned to that customer. No customer ID can be supplied by the browser. The API returns `401` for an invalid/revoked session, `503` for a data-service failure, and never returns another customer's policies. A check in progress and an error/retry state are shown separately from an empty result. If there are no policies assigned yet, the list correctly says so. Policies already removed by retention cannot be displayed.
* When both an active/upcoming policy and an expired one are present, the active/upcoming cards and the latest retained expired policy are shown together; the account-completion banner is not shown. “Quote” continues to mean a retained expired policy, as previously specified.
* Updated the branded header, drawn Union flag, camera/registration control, incident icon, circular Continue/Buy arrows, footer vehicle/GoShare icons, frosted translucent fixed footer, points icon, incident help icons, selected-policy presentation, and calendar edit/month controls. UI styling was compared against the provided screenshots and video at 320px and 390px. The appearance of blur, fonts, safe areas and native date inputs may vary by browser/device; exact pixel identity cannot be guaranteed.
* The manufacturer logo integration from the previous package is retained. Incident records are not saved or submitted; Continue and Add External Party steps are not connected. Other navigation and policy actions remain placeholders where previously documented.

## Verification

After project dependencies are installed, run from `goshorty/`:

```sh
npx next typegen && npx tsc --noEmit
npx eslint src/components/AppNavigation.tsx src/components/StartupGate.tsx src/components/account/AccountHome.tsx src/app/api/customer/policies
npm run build
node --conditions=react-server --import tsx --test tests/goshortyHomeData.integration.test.ts tests/goshorty-vehicle-logos.test.ts
```

Browser tests need Playwright and Chromium separately (`npm install --no-save --no-package-lock playwright` then `npx playwright install chromium`; some OSes need `npx playwright install-deps chromium`). They start temporary loopback-only servers:

```sh
node tests/goshorty-startup-policy-ui.mjs
node tests/goshorty-account-ui.mjs
node tests/goshorty-vehicle-logos-ui.mjs
node tests/goshorty-account-e2e.mjs
```

The tests use fabricated records, disposable MongoDB and mocked logo/provider responses, not live customer data, real provider credentials or email. The end-to-end test signs in to an isolated database, creates a fake policy after the home screen loads, confirms selection refresh and isolation, checks a valid-session relaunch and tests revocation. No live production database was accessed.
