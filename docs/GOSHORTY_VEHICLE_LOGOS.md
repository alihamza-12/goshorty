# GoShorty policy manufacturer logos

## Scope and prerequisites

This update assumes the preceding GoShorty policy lifecycle and signed-in home updates have already been applied. Apply this ZIP as an overlay to the existing `goshorty/` folder; preserve existing files and environment configuration. Deploy/rebuild and restart the GoShorty Next.js app. No changes to the Cuvva backend or RegCheck vehicle lookup are included.

Each policy card, recent-policy shortcut, selection card and assigned-policy card selects a logo from that policy vehicle's database make. Vehicle make/model and other vehicle details remain the existing RegCheck/database values: this service does not update vehicle details or change the RegCheck lookup.

The browser can immediately show a bundled local logo while an independent authenticated, same-origin POST obtains a logo. The Next.js server derives vehicle registrations from the signed-in customer's GoShorty policies; the browser cannot submit an arbitrary registration to the new endpoint. For a manufacturer, the server calls the owner-supplied GoShorty endpoint with a registration from that customer's policy. It accepts only a matching manufacturer and a valid HTTPS image URL under `cdn.goshorty.co.uk/Strata/Manufacturer_logos/`. Only the logo is used; the provider's vehicle description and other details are discarded.

As requested, the exact supplied `session_id` and `client_ip` are in `src/lib/vehicle-logos/service.ts`, not environment variables. **The supplied `67.999.812.222` is not a valid IPv4 address.** Whether the provider accepts this value and whether the example session remains usable are unverified; the provider may reject either. Correct the constants in that file if the provider requires different values, then rebuild/restart. No actual provider request was made during tests. Contact the API owner to confirm access, permitted use and its session/IP requirements. Using this feature in production transmits the relevant registration to that third-party service; review customer privacy disclosures and any associated cost.

## Cache and fallbacks

* Remote success is cached by normalized **manufacturer**, not registration, in the independent MongoDB collection `goshorty_manufacturer_logos`; this stores a URL and timing/lease fields, not vehicle/customer data. Cache successes for 30 days; use an atomic lease to coalesce concurrent lookups and limit concurrent provider calls to four per request. A failure triggers a one-hour retry delay; a previous valid cached URL is retained. The same make can use the result across that customer's policy cards and across later sessions.
* If the lookup fails, gives a mismatched make/unsafe URL, times out, or its displayed image fails to load, the UI uses the **184 bundled local manufacturer logos** in `public/manufacturer-logos/`, matched by normalized make and a few exact aliases. These files are deployed with the GoShorty server, so fallback does not require the third-party service or CDN. Unknown makes show their name instead of an incorrect manufacturer's logo. There is no guarantee the collection contains every make; add a reviewed image and corresponding `src/lib/vehicle-logos/brands.json` entry for a missing make. Redeploy afterward.
* A failed database/cache lookup does not block the account home; the local image or make text still appears. The separate logo API does not affect the home API, policy details, incident data, or RegCheck writes. Returning to the account can retry according to the cooldown.
* A logo response may be stale for up to 30 days; a stale cached image is reused on provider failure. If the image itself fails, the browser falls back locally.

## Assets and rights

The bundled fallback catalog was obtained from `vehiclespecs/brand-logos` at commit `3f0929e70e0a9a2a502063edc4b3e5c0146cba74`: https://github.com/vehiclespecs/brand-logos . `public/manufacturer-logos/LICENSE.metadata.txt` is that project's license for its metadata/organization; **it does not grant rights to the trademarked logo images**. The images belong to their respective owners. Review the providers' terms and the brand owners' permissions/guidelines before commercial use. The endpoint's CDN logos have their own terms.

## Tests

From `goshorty/`, with project dependencies and a disposable MongoDB binary available:

```sh
node --conditions=react-server --import tsx --test tests/goshorty-vehicle-logos.test.ts tests/goshortyHomeData.integration.test.ts
npm run test:vehicle-lookup
npx next typegen && npx tsc --noEmit
npx eslint src/lib/vehicle-logos src/app/api/customer/logos src/components/account/AccountHome.tsx
npm run build
```

The browser tests need Playwright and Chromium installed separately (Playwright is not added to package dependencies):

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node tests/goshorty-vehicle-logos-ui.mjs
node tests/goshorty-account-ui.mjs
node tests/goshorty-account-e2e.mjs
```

Playwright may additionally need system libraries (`npx playwright install-deps chromium`). Browser tests start loopback-only Next servers. API/provider/CDN responses are mocked; all customer records, vehicle registrations, sessions, policies and balances in tests are fabricated, with MongoDB memory servers and no live customer data or email. Never run these tests against a production database. Tests verify multiple makes, the supplied request payload, wrong makes/unsafe URLs, owner/session isolation, coalescing/cooldown, local fallback and failed image loading, plus existing RegCheck behavior.
