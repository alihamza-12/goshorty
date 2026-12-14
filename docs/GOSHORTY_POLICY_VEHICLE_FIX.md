# GoShorty policy vehicle field fix

Apply on top of the previously delivered GoShorty policy-management development update; this ZIP includes only updated/new files for this fix. Deploy the Cuvva backend first and rebuild/restart the frontend and backend using the existing deployment process. No environment changes or data migration are needed.

## Cause and behavior

The earlier Create Policy implementation intentionally sent an empty customer ID to the shared vehicle component for GoShorty to prevent a GoShorty ID being sent to Cuvva's customer-history API. That component interpreted the empty ID as "select a customer first" and disabled the registration input. The selected GoShorty Customer ID is now passed with a project discriminator; Cuvva continues to use its existing history endpoint.

For an authorized GoShorty customer, the input now enables and uses the same shared vehicle search, existing vehicle collection, lookup/manual-entry behavior and saved vehicle selection as Cuvva. On mobile, GoShorty's search button stays alongside the input so the dropdown does not cover it. Changing the selected GoShorty customer clears any prior selected vehicle, and switching projects clears the selection.

GoShorty history comes from `GET /api/management/goshorty-users/:id/vehicles`: only a Super Admin can access it, and the server matches the creating Super Admin, GoShorty project and Customer role. It reads distinct vehicles associated with that customer's **currently existing** GoShorty policy records and returns an empty list if none exist. It does not query Cuvva customer or policy history. It does look up the resulting vehicles in the already shared vehicle collection. Failed/empty history does not disable registration search.

**Limitation:** GoShorty policy deletion does not yet archive vehicle history; deleted GoShorty policies cannot contribute previous vehicles. Existing policy increment warnings still apply: GoShorty insurance/underwriter integration, approved documents, concurrent issuance safeguards and full policy management parity remain unfinished. This fix does not make the policy flow production-ready.

## Verification

The Cuvva frontend production build and all 11 pre-existing backend test scripts passed. The isolated GoShorty creation and policy suites passed against disposable MongoDB. Extended history tests cover empty and populated histories, deduplication, wrong project/creator, invalid IDs, other Super Admins, Sub Admins, and Cuvva users/policies. A mocked Chromium component test checked desktop and 320/375/390px layouts, both Cuvva and GoShorty customer histories, shared database suggestions and Search, project/customer reset, and submission of the selected vehicle to the GoShorty policy API. No live database, paid RegCheck lookup, real insurer, customer email or live preview was used. The frontend build retains its existing Browserslist and bundle-size warnings.

To rerun the browser regression, install the Cuvva frontend dependencies and optionally Playwright/Chromium in the GoShorty development environment, then run `node tests/goshorty-policy-vehicle-ui.mjs` from `goshorty`. The test uses mocked HTTP routes and a temporary loopback Vite process and removes its generated harness on exit. The backend isolated integration test can be run from `cuvva-backend` with `mongodb-memory-server` available on `NODE_PATH`.
