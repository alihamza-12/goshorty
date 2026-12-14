# GoShorty policy-management work: development increment

**Not ready for real insurance, production deployment, or live customers.** The new records are an administrative prototype, not an insurer quote, issued contract or proof of cover. Insurer integration, underwriter approval, complete policy lifecycle and approved documents do not exist. This increment does not yet provide exact Cuvva feature parity; see the outstanding items below.

## Implemented

- Super Admin policy creation requires a project selection before choosing a customer. Cuvva selection still loads existing Cuvva users and posts to the existing Cuvva policy endpoint. GoShorty selection loads only GoShorty Customers created by the logged-in Super Admin and posts to a separate API. Existing shared vehicle catalog is used; this means the common vehicle search/edit flow can modify shared vehicle records, just as it does for Cuvva. No Cuvva policy/user record or generator is intentionally migrated or altered.
- GoShorty policy records are tagged `project: goshorty` in `goshorty_policies`, with unique indexed policy number `GSA53402` plus five randomly generated digits and separate quote reference `13174-54023-` plus five randomly generated digits. References are allocated on administrative policy creation, **not** during a real quote flow. The five-digit suffix gives only 100,000 possible values per reference type; collisions are retried with bounded attempts, and exhaustion must be planned before scale. Deleting records allows their numbers to be reused; permanent reservation is not implemented.
- Dedicated GoShorty Policies sidebar, searchable list, details, edit/status and confirmed delete. Only the creating Cuvva Super Admin can use the new GoShorty endpoints. Other users, other creators' IDs, Cuvva customer IDs and direct manipulation of project/customer/creator are rejected. Date, time, amount, card marker and enum validations are applied; GoShorty-only overlaps are checked. Status is derived using the existing UK-time helper. New Customers receive a unique indexed eight-digit client reference ending `/001` at creation; legacy GoShorty users are not modified/backfilled. The reference appears in the creation result, account details and search.
- The separate mail helper uses only the following Cuvva backend environment variables (example file included):

  `RESEND_goshortlyusers_API_KEY=`

  `GOSHORTY_EMAIL_FROM=godhortly@client.xavoryn.tech`

  Put the real key in the private environment, never the source/ZIP. This exact requested sender differs from the screenshot's verified `client.zavoryn.tech` domain. Verify the actual sender domain in the Resend account; the placeholder is not verified by these tests. Resend can send using a verified domain but that does not provision a Gmail mailbox. Missing credentials or failed mail are reported in the policy result; successful SMTP acceptance is not proof of final inbox delivery. The separate GoShorty temporary text email includes no attachments and explicitly says it is not an insurance certificate. Cuvva's existing Resend configuration, email, attachments and template remain unchanged.

## Outstanding / deployment blockers

1. Real quote retrieval, insurance pricing, actual insurer/underwriter binding, payment processing and approved GoShorty wording, certificate, attachments and dynamic customer email are not connected. Do not treat this as a live policy system.
2. Concurrent GoShorty policy creation/update can race the overlap check. Cross-project vehicle overlaps are not jointly enforced because Cuvva's unchanged flow does not know about GoShorty. Customer deletion and policy creation can race. Resolve using an appropriate transactional/locking design, unique reservation/audit strategy, and staging tests before enabling production writes.
3. Unlike Cuvva, GoShorty customer deletion currently **blocks** while GoShorty policies exist; delete them individually first. It does not cascade. GoShorty policy delete does not archive customer-vehicle history or write Cuvva-style audit/notification rows. The later vehicle-lookup fix adds previous vehicles from currently existing GoShorty policies only. Archived/deleted-policy history, automatic retention, background notifications, reports and document download are not implemented for GoShorty; they must not be routed to Cuvva records. Existing GoShorty users have no client reference until a safe, approved backfill is designed.
4. The lists fetch all pages/client-side; not yet assessed at scale. The email flow lacks a durable outbox, retry/delivery tracking and audit; SMTP success means accepted, not delivered. Verify indices, backup/rollback, CSRF and complete authorization, concurrent reference collisions and staging deployment before live use.

## Verification

Cuvva backend's existing 11 test scripts, isolated GoShorty user creation suite, separate disposable MongoDB policy CRUD/isolation/validation suite, and fake-transport GoShorty mail unit test passed. Cuvva frontend production build and GoShorty lint/build passed. Mocked component/browser tests exercised project switching, customer filtering and GoShorty policy deletion on desktop and 390px. No live database, Resend account, actual email or external policy service was used; no live preview was started. Frontend build reported the existing Browserslist and bundle-size warnings.

Apply only as an isolated development increment on top of previously delivered user creation/sign-in/account-controls updates. The ZIP contains only updated/new files. `npm ci` uses existing project lockfiles; the optional isolated integration test needs `mongodb-memory-server`. This is source-only; nothing has been deployed.
