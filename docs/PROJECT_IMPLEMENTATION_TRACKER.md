# Cuvva & GoShorty — Project Implementation Tracker

**Last updated:** 2026-11-30, 14:25 PKT (system-supplied date and workspace clock time; the workspace clock reports a different calendar date, so the timestamp should be confirmed).  
**Current stage:** GoShorty vehicle lookup implemented for isolated testing; real test-database and RegCheck validation still pending.  
**Development order:** 1. Build and deploy GoShorty independently, module by module. 2. Connect the same MongoDB database in staging and verify isolation. 3. Integrate shared verified vehicle lookup. 4. Gradually enhance the existing Cuvva Super Admin. 5. Final integration and security validation.  
**Next recommended task:** Configure an authorized test database and RegCheck account locally, perform a supervised non-production lookup, then implement the success/failure screens when provided.  
**Status key:** ☑ Completed and verified; ◐ In progress; ☐ Pending; ⚠ Blocked. A source-code review is marked complete only as analysis, not as an implemented or production-verified feature.

## Progress summary

**Task counts and percentages:** See the automatically calculated summary at the end of this document. Percentages use completed checklist items divided by all checklist items, including analysis items; they are not a measure of feature completeness. The GoShorty, Cuvva and integration subtotals are grouped by section as shown there.

**Completed so far:** inspected the repositories; added a GoShorty server lookup endpoint against the existing Cuvva test registry, a RegCheck adapter, temporary UI feedback and isolated tests. No Cuvva application source or live database was changed. Real test-database credentials and RegCheck calls were not tested.  
**Open blockers:** real test database URI, RegCheck account, owner ID and existing index require user configuration and verification; no real provider response has been tested; cross-app concurrency and normalized uniqueness need later Cuvva integration; production database, deployment configuration and credentials were not accessed; Cuvva frontend baseline lint fails; Cuvva's hard-coded administrator seed credential needs an owner-led security response.  
**Verification scope:** Static source review and local checks, not an exhaustive line-by-line audit, penetration test, live database validation, or deployed application verification. Git checkout versions may differ from running production.

## Source inventory and current architecture

- GoShorty frontend: `goshorty` at `d35fcc8`, with existing uncommitted registration UI changes. Next.js 16 / React 19, App Router, PWA and `src/lib/api.ts`. A same-origin Next.js API route now provides test-phase vehicle lookup and a cached MongoDB connection; there is no separate GoShorty backend service or full domain model yet. Sign-in, password reset, quote retrieval and plate recognition remain placeholders. Camera capture exists but does not recognize plates. Existing startup and UI are to be preserved.
- Cuvva backend: `cuvva-backend` at `7566378`. Express, Mongoose and MongoDB connection via `MONGODB_URI`; models for User, Policy, Vehicle, CustomerVehicleHistory, NotificationDelivery, AuditLog and CuvvafyPricing; cron jobs, email, PDF and OneSignal integrations. Role checks are in route handlers and middleware. Existing `auditLogger` and `ownershipGuard` modules are stubs and cannot be assumed to enforce protection.
- Cuvva frontend: `cuvva-frontend` at `57606a6`. React / Vite, Redux and RTK Query / Axios, role-aware customer and admin screens. Some customer features use browser localStorage; not every screen represents persisted or completed backend functionality.
- Authentication: Cuvva login issues cookie-based JWT access and refresh tokens. Current access token has user ID, role and email but no project/audience binding; refresh tokens are stored on the user and also lack a project boundary. VerifyJWT checks the cookie and current user. Registration is admin-authorized, not public self-registration. Existing cookies use `SameSite=Lax`; cross-site deployments need a deliberate cookie and CSRF design.
- Users and policies: Cuvva schemas and route queries have no project field. Users have globally unique email and a partial globally unique customer licence index; policy numbers and vehicle registration are globally unique. Existing referenced user, vehicle and policy ObjectIds, customer ownership, indexes, jobs and APIs must be preserved during integration.
- Vehicle lookup: customer plate search calls RegCheck directly from the browser with configured/fallback account identifiers and caches in localStorage. Admin policy lookup checks Cuvva's existing Vehicle collection, then can call RegCheck; a recent manual vehicle can be reused without verification. Vehicle records mix shared attributes with `createdBy`, admin association and policy references, and `lookupSource`/`regCheckData` do not provide a server-trusted verification guarantee. Current `createdBy`, year, fuel, make and model constraints complicate public/independent lookup.
- Background behavior: status/notification jobs scan policies and the retention job can permanently delete eligible expired policies after a configurable period (20 days by default). They do not currently have project filters. Simply pointing GoShorty at the existing database is unsafe until all writers, readers and jobs are scoped.
- Deployment: checked-in GitHub workflows deploy frontend and backend to EC2 on `main`; backend uses PM2. Actual deployed revision, environment, infrastructure, backup and access status were not verified. GoShorty production hosting and independent backend deployment are not yet specified.

## Architectural decisions, conflicts and safety gates

- **Source of truth:** The user's later master prompt supersedes the earlier rollout order: implement standalone GoShorty first; defer changes to deployed Cuvva and cross-project administration until after staging integration. The eventual target is the same MongoDB database, not merely two databases on the same server.
- **Backend boundary:** For vehicle lookup only, the user approved the existing Cuvva vehicles collection in a non-production test database containing Cuvva data. This implementation uses a same-origin Next.js server endpoint with modular database and provider services. The broader independently deployable backend architecture and project-aware domains still require agreement. Do not connect this test-phase lookup to Cuvva production.
- **Isolation:** Project must be established by trusted server configuration and verified identity, never solely by a client header or field. Normal routes constrain every read/write/aggregation/populate/export and worker; missing project matches Cuvva only. Unknown, null or invalid project values should not silently become GoShorty; define handling and test it explicitly. Administrative cross-project operations use separate, explicitly authorized endpoints and target-project validation.
- **Authentication:** Recommend distinct issuer/audience, keys and cookie names or equivalent cryptographic isolation, protected refresh/logout, controlled token migration for legacy Cuvva sessions, and generic wrong-project login errors. Cookie SameSite/Secure, allowed origins, CSRF, session revocation and cross-domain browser policy depend on final domains. Do not implicitly grant the Cuvva Super Admin ordinary GoShorty login; grant only explicit future Cuvva admin operations.
- **Indexes and shared identities:** Existing globally unique email and licence indexes can conflict with independently created accounts. Whether the same email/licence can exist separately in both apps must be decided before a staged index or collection strategy is selected. Compound/partial uniqueness for legacy missing-project records needs a tested normalization/migration and rollback plan; do not drop or rebuild production indexes without approval. Policy numbers and normalized registrations also require collision analysis.
- **Vehicle collection decision for testing:** The user selected Cuvva’s existing `vehicles` registry. GoShorty stores its own server-verified snapshot within a record and returns a sanitized DTO. For test compatibility, complete legacy automatic records are also reused based on Cuvva’s client-supplied markers; these are not independent proof of verification. New vehicles require a configured existing active Cuvva admin as owner and an existing unique registration index. Cuvva has not yet been updated to consume the snapshot, and its existing path does not share GoShorty locks. Full shared integration and normalized uniqueness remain pending.
- **Verification trust:** Browser-supplied `lookupSource` or raw provider payload is not independent proof of verification. The current compatibility path accepts these Cuvva markers for testing; a trusted backend provenance mechanism must replace or constrain that assumption before production. Normalize registration consistently, enforce a tested unique index, and use atomic upsert plus distributed per-registration single-flight/lease, expiry and failure recovery to avoid duplicate writes and reduce duplicate paid calls across instances. Unique indexes alone do not prevent simultaneous external calls. Decide refresh/staleness policy and provider terms; current Cuvva's recent manual reuse conflicts with the requested always-verify-unverified rule.
- **Migration/cutover:** Starting with an independent database raises a data-movement/cutover question for GoShorty users, sessions, policies, vehicle IDs, indexes and secrets. Preserve IDs where feasible; plan and test collision handling, backup/restore, write freeze or synchronization, idempotence and rollback. Do not migrate or alter production without explicit authorization.
- **Security warning requiring owner action:** `utils/seedSuperAdmin.js` contains a hard-coded administrator email and password and can seed the account at backend startup. Whether it exists or is active in production is unknown. An authorized operator should urgently verify exposure, rotate/disable any affected credential and inspect access logs through their normal secure process. Do not share credentials here. Source review also found disabled Express rate limiters, cookie values logged by `/api/customers/me` and the dev refresh logger, and browser-visible RegCheck account identifiers. These need a separately approved remediation plan that preserves existing functionality.
- **Safety:** Never connect to, seed, migrate, delete from or change live data automatically. The Cuvva cron jobs and auto-indexing make simply starting a second backend against the production database especially unsafe. Integration requires non-production rehearsal, backups, deployment gates, monitoring and rollback.

## Roadmap and release gates

1. **Independent GoShorty:** approve module scope and identity rules; build a separate API and database foundation; add authentication, roles, clients, policies and backend-only vehicle lookup incrementally; integrate the UI only as specified; test and safely deploy each stable module independently.
2. **Staging shared database:** inventory a safe representative Cuvva snapshot and GoShorty dataset, indexes, references and cron jobs; decide schema and identity strategy; implement project-safe queries and token boundaries, with legacy missing-project records remaining Cuvva; rehearse GoShorty data cutover and rollback.
3. **Shared vehicle lookup:** establish one canonical verified record per normalized registration with provider-proven verification, atomic writes and coordinated lookups; adapt both apps in staging without exposing private admin relationships or changing policy references unintentionally.
4. **Cuvva centralized management:** only after integration is stable, introduce explicitly authorized project selection and filtered user, Sub Admin, client and policy operations to the existing Super Admin, retaining original Cuvva contracts and ownership restrictions.
5. **Final integration:** run negative and positive authorization tests, legacy regressions, concurrency/provider and migration tests, backup restoration and deployment/rollback rehearsals; obtain approval before production cutover and monitor both products.

## Decision register

- **D1 — Duplicate identity policy:** May the same email and/or driving licence be used by separate Cuvva and GoShorty accounts? Existing global indexes currently prohibit this.
- **D2 — Standalone administrator/bootstrap:** Before Cuvva centralized administration exists, who can securely provision/manage GoShorty Sub Admins and clients without creating a permanent duplicate Super Admin? Define temporary bootstrap, scope and retirement.
- **D3 — Independent storage and cutover:** Which isolated development/staging and initial production database/hosting environments will GoShorty use, and which GoShorty data must move into the future shared database?
- **D4 — Authentication and domains:** What are final app/API domains, allowed login methods, self-registration or admin-provisioning rules, session lifetime, reset and recovery requirements? These determine cookie, CSRF and deployment design.
- **D5 — Vehicle provenance:** User selected the existing Cuvva Vehicle collection for non-production testing. Legacy `regcheck` markers are accepted for test compatibility, but are not independently verifiable. Still agree legacy migration, verified-data expiry/refresh, full cross-app locking, normalized uniqueness, and provider licensing before shared production integration.
- **D6 — Business policy rules:** Define GoShorty's roles, ownership, client fields, policy issuance, pricing, transactions, retention and required external integrations before implementing those modules.
- **D7 — Production ownership:** Who can verify the seeded administrator exposure, rotate credentials, approve backup/restore and authorize staging or production deployment? Never send database passwords or API keys in chat.

# Detailed implementation checklist

## A — Initial codebase analysis
- ☑ A01 Inspect GoShorty project structure, UI, API client and current backend status. Evidence: source tree and route/component review.
- ☑ A02 Inspect Cuvva backend structure, MongoDB connection, models, route inventory and dependencies. Evidence: `config/database.js`, `models/`, `routes/`.
- ☑ A03 Inspect Cuvva authentication, JWT, cookies, role and ownership handling. Evidence: `routes/auth.js`, `middlewares/auth.js`, management and customer routes.
- ☑ A04 Inspect Cuvva policy management, references, jobs and retention. Evidence: `routes/policies.js`, `models/Policy.js`, cron and notification services.
- ☑ A05 Inspect both vehicle-lookup paths, caching, source markers and persisted vehicle model. Evidence: `vehicleApi.js`, `PolicyVehicleLookup.jsx`, `routes/vehicles.js`, `models/Vehicle.js`.
- ☑ A06 Inspect frontend/API integration, deployment workflow and environment variable names without exposing values. Evidence: API clients and `.github/workflows/`.
- ☑ A07 Identify legacy, security, database, index and rollout conflicts and document the roadmap and decisions above.
- ☑ A08 Run GoShorty local lint and production build. Evidence: both commands passed; no live preview started.
- ☑ A09 Run the Cuvva backend existing local test suite. Evidence: all 11 npm test scripts passed with simulated failure-path logs; no live database was connected.
- ☑ A10 Run Cuvva frontend local build and lint as baselines. Evidence: build passed; lint failed with 176 errors and 7 warnings; no code was changed to fix it.
- ☑ A11 Create the initial Markdown and PDF tracker and validate that both files exist and contain the checklist. Evidence: document-generation and readback checks.
- ☐ A12 Verify checked-out commits match the deployed Cuvva frontend and backend releases, using authorized non-secret deployment information.
- ☐ A13 Inventory actual Cuvva production/staging database collection names, index definitions, data distributions and legacy values through an approved read-only process.
- ☐ A14 Obtain stakeholder confirmation of architecture, decisions, first-module scope and release sequence before implementation.

## B — GoShorty architecture
- ◐ B01 Specify an independently deployable backend and isolated initial database, with configuration per environment.
- ◐ B02 Agree backend framework, repository layout, domain modules, service boundaries and API versioning.
- ☐ B03 Design stable project identifiers and central project context/query helpers from day one.
- ☐ B04 Make all new project-specific records explicitly `project: go_shortly`; reject untrusted project overrides.
- ☐ B05 Design data models and relationships for future shared database cutover without breaking IDs.
- ☐ B06 Separate public, authenticated and admin APIs and define validation, error and response conventions.
- ☐ B07 Document service ownership, connection pooling, lifecycle, observability and configuration.
- ☐ B08 Preserve GoShorty's existing startup, branding, PWA and UI except for specifically requested integration.

## C — GoShorty backend
- ◐ C01 Establish isolated development configuration and environment validation without committing secrets.
- ◐ C02 Implement the approved backend foundation and database connection lifecycle.
- ◐ C03 Implement centralized request validation, sanitized errors and structured secret-safe logs.
- ☐ C04 Implement server-established project context and scoped data access for reads and writes.
- ☐ C05 Provide narrowly scoped health and readiness checks that do not expose sensitive information.
- ☐ C06 Add tests and document local setup, failure modes and operational procedures.
- ☐ C07 Review project-scoping of all aggregations, background tasks, notifications and exports.

## D — GoShorty authentication
- ☐ D01 Confirm registration/provisioning, account recovery, session duration and social-login requirements.
- ☐ D02 Design credentials and password hashing compatible with independent accounts and future cutover.
- ☐ D03 Implement approved account registration or admin provisioning with validation.
- ☐ D04 Implement GoShorty login with generic invalid-credentials responses for wrong-project accounts.
- ☐ D05 Issue access and refresh sessions bound to GoShorty using approved issuer/audience/key boundaries.
- ☐ D06 Validate token issuer, audience, signature, expiry, project, current user state and role on requests.
- ☐ D07 Implement secure refresh, logout, revocation and expired/suspended account handling.
- ☐ D08 Implement approved forgot-password and reset flow with safe expiry and non-enumerating responses.
- ☐ D09 Configure cookie names, HTTPS, SameSite, CORS and CSRF controls for actual domains.
- ☐ D10 Test authentication lifecycle, wrong-project credentials and token/refresh replay against both boundaries.
- ☐ D11 Deploy authentication only after tests and approval; do not change Cuvva authentication in this phase.

## E — GoShorty roles and permissions
- ☐ E01 Define GoShorty role matrix and permission ownership with stakeholder approval.
- ☐ E02 Define secure initial administration/bootstrap and its eventual retirement or transition.
- ☐ E03 Enforce permitted roles in backend middleware and service operations.
- ☐ E04 Prevent Sub Admins from creating Sub Admins unless an explicitly approved rule permits it.
- ☐ E05 Enforce project and assigned-owner checks on Sub Admin operations and client access.
- ☐ E06 Prevent Clients accessing other clients' records or unauthorized functionality.
- ☐ E07 Test all permitted and denied role/ownership combinations, including altered request parameters.

## F — GoShorty user management
- ☐ F01 Specify account fields, lifecycle, project association and uniqueness policy.
- ☐ F02 Implement project-tagged creation, listing, retrieval and permitted updates.
- ☐ F03 Validate role assignment and prevent unauthorized project changes.
- ☐ F04 Implement scoped suspension, reactivation and deletion only if approved by business rules.
- ☐ F05 Test cross-project IDs, mass assignment, duplicates and role escalation.

## G — GoShorty client management
- ☐ G01 Define client schema, required fields and ownership relationships.
- ☐ G02 Allow authorized Sub Admins to create and manage only their permitted clients.
- ☐ G03 Implement scoped queries, updates and safe delete/retention behavior.
- ☐ G04 Test client privacy, ownership, validation and project isolation.

## H — GoShorty policy management
- ☐ H01 Define policy, quote, pricing, transaction, payment and document rules before implementation.
- ☐ H02 Design project-tagged policies and compatible references to client, creator and vehicle.
- ☐ H03 Implement authorized policy creation with server-side client/project validation.
- ☐ H04 Implement project-scoped list, retrieve, update, delete and document operations.
- ☐ H05 Prevent unauthorized cross-client and cross-project policy access or manipulation.
- ☐ H06 Define and implement safe status, notification and retention jobs for GoShorty only.
- ☐ H07 Test policy ownership, project filtering, business validation and background jobs.

## I — GoShorty vehicle lookup
- ☐ I01 Specify provider account, terms, allowed use, fields, cost limits and failure behavior.
- ☑ I02 Build a server-side provider adapter with server-held credentials and sanitized logs.
- ◐ I03 Normalize and validate registration consistently; define uniqueness across environments.
- ☑ I04 Check the local authoritative lookup before using the external provider.
- ☑ I05 Return a verified cached vehicle without an unnecessary provider request.
- ☑ I06 Treat manual/unverified records as unverified and request provider verification before returning them as verified.
- ☑ I07 Validate provider responses and set trusted verification metadata only on successful server verification.
- ☑ I08 Save verified data before returning success, with safe error behavior.
- ◐ I09 Use atomic upsert and unique normalized-registration indexing to prevent duplicate records.
- ◐ I10 Coordinate simultaneous provider requests across processes with bounded leases, retries and recovery.
- ◐ I11 Test provider failures, validation, duplicate requests, concurrent requests and cache behavior.
- ☑ I12 Keep private project ownership and user/policy data out of vehicle lookup responses.

## J — GoShorty frontend
- ☐ J01 Preserve current visual design, startup, navigation and PWA behavior unless specifically requested.
- ☐ J02 Integrate authentication screens with approved GoShorty backend endpoints when specified.
- ◐ J03 Integrate vehicle registration/lookup with the approved server-side API when specified.
- ☐ J04 Integrate client, quote and policy flows incrementally as their requirements are supplied.
- ☐ J05 Connect reset, quote retrieval, Apple/Google sign-in and plate recognition only when specified and implemented.
- ◐ J06 Validate mobile/browser behavior, accessibility, errors and PWA cache/session safety.
- ☐ J07 Investigate previously observed stale service-worker/client asset and hydration mismatch in a controlled non-production test; a clean browser alone did not establish the contaminated-cache fix.

## K — GoShorty testing
- ☐ K01 Add unit tests for domain rules, project context, validation and provider normalization.
- ◐ K02 Add API integration tests against isolated test MongoDB, never production.
- ☐ K03 Add authorization and ownership negative tests for every protected module.
- ☐ K04 Test independent database operation and project-tagged new records.
- ◐ K05 Add concurrency tests for verified lookup and external-call coordination.
- ☐ K06 Run module regression, frontend, lint and build checks before each release.
- ☐ K07 Document failures and do not mark a feature complete until verification passes.

## L — GoShorty deployment
- ☐ L01 Agree isolated staging and production hosting, database and secret management.
- ☐ L02 Configure least-privilege credentials, HTTPS, backups and monitoring.
- ☐ L03 Create a tested release and rollback process for each module.
- ☐ L04 Deploy approved stable modules independently without altering Cuvva production.
- ☐ L05 Verify health, auth boundaries, data isolation and rollback after deployment.

## M — Shared MongoDB integration
- ☐ M01 Wait until GoShorty is sufficiently developed, tested and independently deployed before integration.
- ☐ M02 Inventory current collections, project-specific data, indexes, references, jobs and API dependencies.
- ◐ M03 Agree same-database topology, physical collections, identity uniqueness and access model.
- ☐ M04 Design and centrally implement missing-project-as-Cuvva and explicit-project-as-GoShorty filters.
- ☐ M05 Ensure legacy Cuvva records with missing project remain visible and usable; never treat them as GoShorty.
- ☐ M06 Ensure all newly written project-specific records contain a valid project identifier.
- ☐ M07 Scope every query, aggregation, populate, write, report, job, notification and deletion path.
- ☐ M08 Review user email, licence, policy-number and registration uniqueness with realistic duplicate data.
- ☐ M09 Plan collision handling, index changes, backfill only if approved, and rollback without mandatory legacy migration.
- ☐ M10 Plan GoShorty data and account cutover, object IDs, sessions, write consistency and reconciliation.
- ☐ M11 Back up and restore-test all affected data in staging before an approved production migration.
- ☐ M12 Rehearse integration on isolated staging with sanitized representative data, not production traffic.
- ☐ M13 Validate project isolation, relationships, jobs and independent behavior before any production switch.
- ☐ M14 Execute production integration only after explicit approval, monitoring and a tested rollback gate.

## N — Shared vehicle lookup integration
- ◐ N01 Decide canonical collection strategy and preserve existing Vehicle ObjectIds/policy references as required.
- ◐ N02 Inventory legacy manual and RegCheck records; define which, if any, can be trusted as verified.
- ☐ N03 Maintain one authoritative shared verified lookup, not duplicate parallel authoritative collections.
- ☐ N04 Preserve project-specific associations separately from the sanitized shared vehicle response.
- ☐ N05 Allow both applications to reuse a trusted verified registration without another provider call.
- ☐ N06 Send absent or unverified records through provider validation; never mark manual entries verified automatically.
- ☐ N07 Persist trusted verified results before returning them and reuse them across apps.
- ☐ N08 Test normalized uniqueness, concurrent upserts and cross-instance paid-call coordination.
- ☐ N09 Keep external credentials on the backend and agree freshness/refresh and failure policies.
- ☐ N10 Validate migration, permissions, Cuvva compatibility, credit usage, rollback and provider terms in staging.

## O — Cuvva backward compatibility
- ☐ O01 Preserve current Cuvva API contracts, UI, users, role rules and records while adding project-aware operations.
- ☐ O02 Include both missing-project and explicit `cuvva` records in all normal Cuvva operations.
- ☐ O03 Preserve legacy login credentials and establish a safe transition for legacy access and refresh tokens.
- ☐ O04 Verify legacy Sub Admins and Clients can authenticate and access only permitted records.
- ☐ O05 Preserve existing policy references, customer ownership, notifications, PDFs and provider integrations.
- ☐ O06 Scope status, retention, notification, audit and cleanup jobs to their intended project.
- ☐ O07 Test existing Cuvva end-to-end workflows and APIs against representative legacy data in staging.
- ☐ O08 Resolve or explicitly baseline the existing frontend lint failures without unapproved rewrites.

## P — Cuvva Super Admin enhancements
- ☐ P01 Defer Cuvva dashboard/backend cross-project changes until shared database integration is stable.
- ☐ P02 Use the existing authorized Cuvva Super Admin; do not add an unnecessary second permanent Super Admin.
- ☐ P03 Establish explicit server-side cross-project administrative authorization and audit requirements.
- ☑ P04 Add a single-select Cuvva/GoShorty project selector for authorized user creation; isolated backend and UI tests passed, and the user reported creating a GoShorty record in their test database.
- ☐ P05 Add project-specific Sub Admin and Client management views and filters.
- ☐ P06 Add project-specific policy management and access to the sanitized shared vehicle lookup.
- ☐ P07 Test that ordinary Cuvva and GoShorty users cannot use the cross-project administration surface.

## Q — Cross-project user management
- ◐ Q01 Separate new GoShorty records into `goshorty_users` with `project: goshorty`; existing Cuvva records and creation remain unchanged and untagged. Full cross-project identity design remains outstanding.
- ◐ Q02 Validate project, role, creator and allowed fields server-side for GoShorty creation and creator-scoped management; broader cross-project workflows remain outstanding.
- ☐ Q03 Filter Cuvva lists to explicit Cuvva plus legacy missing-project records.
- ◐ Q04 GoShorty directory reuses Account Controls with creator-scoped detail, edit, status and customer delete. GoShorty policy and permission workflows remain outstanding.
- ◐ Q05 Restrict GoShorty creation and management to the creating Super Admin. Direct-ID and selected tamper tests pass; full security review remains outstanding.
- ◐ Q06 Associate GoShorty Customer and Sub Admin records with authenticated creating Super Admin; GoShorty Sub Admin login, customer management and ownership workflows remain unimplemented.
- ◐ Q07 Isolated tests cover GoShorty creation, creator/direct-ID isolation, management, suspension/session revocation and deletion; audit events, shared auth and full cross-project coverage remain outstanding.

## R — Cross-project policy management
- ◐ R01 Super Admin policy creation offers a required project choice; other roles and end-to-end acceptance remain outstanding.
- ◐ R02 Super Admin selector loads Cuvva customers or creator-owned GoShorty customers separately; large-scale pagination acceptance remains outstanding.
- ◐ R03 Dedicated GoShorty API validates Super Admin role, creator, project and Customer record. Concurrency and security review remain outstanding.
- ◐ R04 New GoShorty administrative policy records are tagged and stored in a separate collection; Cuvva records remain unchanged.
- ☐ R05 Treat legacy policies without a project as Cuvva; preserve their existing references.
- ◐ R06 GoShorty Super Admin list/detail/edit/delete and live-policy vehicle history are isolated; approved documents, retention, vehicle-history archive, notifications and reports are not implemented.
- ◐ R07 Disposable API tests cover selected ID, role and creator attacks; mocked desktop/mobile project switching passed. Production concurrency and complete authorization coverage remain outstanding.

## S — Security and authorization testing
- ⚠ S01 Investigate the checked-in hard-coded Cuvva Super Admin seed credential and rotate/disable any affected production credential. Blocked: production access and operator approval are required; do not send secrets in chat.
- ☐ S02 Review and remediate cookie/token logging, disabled rate limiting and externally exposed provider account identifiers under an approved Cuvva security plan.
- ☐ S03 Test legacy and explicit Cuvva accounts can authenticate to Cuvva using existing credentials.
- ◐ S04 Implement GoShorty Customer-only sign-in; isolated tests reject GoShorty Sub Admin, wrong-project and Cuvva-only accounts, while Cuvva does not authenticate GoShorty-only IDs. Real deployed cross-project verification remains outstanding.
- ◐ S05 Test generic failure for wrong credentials, role, project, missing, suspended and expired accounts in isolated GoShorty tests; deployed enumeration and timing review remain outstanding.
- ◐ S06 Test separate GoShorty opaque-session expiration, server-side logout, status/password revocation and Cuvva token isolation in isolated tests; broader cross-project/token/session security remains outstanding.
- ☐ S07 Test project-scoped reads, mutations, queries, reports, documents, workers and direct object references.
- ☐ S08 Test Super Admin's explicit cross-project grant and deny it to all ordinary users and Sub Admins.
- ☐ S09 Test Sub Admin role-creation restrictions and assigned-client ownership.
- ☐ S10 Test project-matched policy/client selection and protect user/policy privacy.
- ☐ S11 Test verified sharing, manual re-verification, provider confidentiality and parallel requests.
- ◐ S12 Test GoShorty auth cookie flags, same-origin checks and no-store responses in isolation; actual proxy, CSRF, logging, CORS and production security review remain outstanding.
- ☐ S13 Conduct approved dependency, threat-model, security and regression reviews before production rollout.

## T — Final integration and deployment
- ☐ T01 Complete independent GoShorty acceptance, deployment and regression testing.
- ☐ T02 Verify a single shared MongoDB database with separated project-specific records and one authoritative verified vehicle lookup.
- ☐ T03 Verify both applications remain independently usable and preserve existing Cuvva workflows.
- ☐ T04 Verify Cuvva Super Admin can securely manage both projects with project-specific filters.
- ☐ T05 Complete all specified positive, negative, legacy, concurrency and integration test scenarios.
- ☐ T06 Rehearse backups, data reconciliation, rollout, traffic cutover and rollback in staging.
- ☐ T07 Obtain explicit stakeholder approval before production database or deployment changes.
- ☐ T08 Monitor both applications, data isolation, provider usage and error rates after approved deployment.
- ☐ T09 Maintain synchronized Markdown/PDF tracker, decision log, verification evidence and change history after every meaningful update.

## Current vehicle lookup increment

- ☑ V01 Add a same-origin GoShorty POST lookup endpoint using the existing Cuvva `vehicles` collection; isolated MongoDB/API tests passed.
- ☑ V02 Preserve existing vehicle owner and policy references when attaching a server-verified snapshot; current provider refresh updates Cuvva vehicle fields. Isolated tests passed.
- ☑ V03 Wire Continue, inline arrow and Enter to the lookup with temporary result/error feedback; headless browser tested using an isolated database.
- ☑ V04 Require a configured existing test admin and existing unique registration index for new vehicle inserts; tests verify failures happen before provider calls.
- ☑ V05 Run GoShorty lint, build, isolated MongoDB/API tests and browser control tests without a live database or paid API call; a new vehicle also validated against the checked-out Cuvva schema and retained its snapshot after a normal Cuvva model save.
- ⚠ V06 Verify actual test-database connectivity, owner/index configuration and a real RegCheck response. Blocked until the user configures their own credentials locally or in an authorized test environment.
- ☐ V07 Add the user-provided success and failure screen designs when supplied.
- ☐ V08 Coordinate Cuvva lookup calls and normalized uniqueness across both applications before production shared integration.
- ☐ V09 Add distributed abuse protection, provider quota controls and agreed verified-data refresh policy before production use.
- ☑ V10 Accept Cuvva-style MONGODB_URI without a database name, defaulting to MongoDB `test`, while honoring named databases; validated against isolated MongoDB and the full local test suite.
- ⚠ V11 Validate this environment configuration and real RegCheck lookup in the user's test database. Blocked: the reported 503 has not been diagnosed from that environment; user-side sanitized diagnostics and provider verification are required. Do not transmit credentials.
- ☑ V12 Add sanitized lookup-stage MongoDB diagnostics and test against a deliberately unreachable database; logs and responses omit connection strings and credentials.
- ☑ V13 Verify the actual Next.js API using isolated MongoDB and a mocked RegCheck response: existing unverified and new vehicles become verified, and repeat requests reuse database snapshots without a second provider call.
- ◐ V14 Investigate Cuvva legacy markers and implement test compatibility; source review shows markers can be client-supplied, so independently trustworthy production provenance remains unresolved.
- ☑ V15 Check and report MongoDB connection during Next.js startup without exposing credentials; tested successful, missing and unreachable database cases with isolated MongoDB, including `next dev` before the first request.
- ◐ V16 Verify real user environment startup diagnostic and complete a real RegCheck lookup. User reported MongoDB connected to `test`; RegCheck returned non-success status and a real successful lookup remains unverified.
- ☑ V17 Compare Cuvva's RegCheck fallback logic and implement optional explicitly configured fallback usernames and safe credit/status diagnostics; verify with mocked responses.
- ⚠ V18 Determine the real RegCheck provider error, account/credit status and complete a successful non-production lookup. Blocked until user supplies sanitized status and uses an authorized provider account.
- ☐ V19 Confirm provider terms, permission and suitable verified-record provenance before any production deployment.
- ◐ V20 Investigate user-reported existing Cuvva vehicle triggering a RegCheck credit error. Compatibility now accepts complete automatic records; the specific record and real user-side outcome remain unverified. Cuvva markers are not independent provider proof.

- ☑ V21 Map successful provider data into Cuvva vehicle fields and raw regCheckData in the shared collection, preserving existing ownership; isolated mocked-provider tests passed.
- ☑ V22 Test complete Cuvva automatic reuse, explicit manual and incomplete fallback, later updates, ownership, concurrency and response privacy in isolated MongoDB; lint, build and 26 tests passed.
- ☐ V23 Verify actual test-database records and a successful real RegCheck lookup with an authorized credited account; no live user data or provider used by the assistant.
- ☐ V24 Implement and validate full Cuvva policy creation and other lookup workflow parity only after requirements and design decisions are agreed.

## Quote and driver UI increment

- ☑ V25 Connect successful lookup to a new vehicle-details form and recent-vehicle previews; isolated browser testing used a mocked lookup endpoint.
- ◐ V26 Implement screenshot-based value, reason, usage, owner and motorhome controls; some option lists and business rules are provisional pending confirmation.
- ☑ V27 Add driver entry screen, manual address, UK/NI/preliminary EU/EEA controls and searchable O*NET occupation list with Other; isolated browser interaction tested.
- ◐ V28 Add camera view and close/torch controls without automatic extraction; physical camera/torch and native iOS behavior remain unverified.
- ◐ V29 Retain quote and driver draft in tab session storage and recent vehicles in local storage, with privacy limitations documented; not suitable for production sensitive-data storage without review.
- ◐ V30 Add EU/EEA and cover details screens shown in supplied screenshots; extra-driver/quote result screens and approved policy creation/business rules remain outstanding.
- ☐ V31 Connect an approved address provider and licence OCR if later requested; validate occupation taxonomy against insurer requirements.
- ☐ V32 Validate visual fidelity on physical iOS and Android devices, keyboard, camera/torch and accessible navigation; no live provider or user database was used.

- ☑ V33 Add visible country-of-issue choices for EU/EEA and shared NI/EU licence-duration choices; verify option lists and old-draft validation using unit tests and an isolated mobile-sized browser. Options beyond the supplied screenshots and insurer eligibility remain unconfirmed.

- ☑ V34 Format and validate date of birth as DD/MM/YYYY, add provisional GB/NI licence format checks and explain missing driver fields; tested valid and invalid examples in a mobile-sized browser. Actual licence verification, insurer eligibility and server validation remain outstanding.
- ☑ V35 Match supplied dropdown chevrons and press/hover appearance, and improve home recent-vehicle scroll and spacing; tested selected phone viewport sizes. Ford mark included; other makes still use text approximations. Physical-device checks remain outstanding.

- ◐ V36 Prevent automatic input-focus magnification in the quote form and request a fixed quote-screen viewport. Production build, unit tests and mobile-sized Chromium interactions passed; verify iPhone/Android installed PWA, keyboard and accessibility behaviour on real devices. Zoom is intentionally restricted on this route at the user’s request and may be overridden by browser/accessibility settings.

- ◐ V37 Implement screenshot-based Cover details form and retain session draft; test duration, device-local dynamic date/time, contact checks, email selection, disabled SMS and back navigation. Terms and privacy labels are non-interactive as requested. Cover validation is not enforced for the checking-screen preview; extra-driver flow, approved start window, live quotation, legal documents, consent and production security remain outstanding.

- ◐ V38 Implement video-based animated vehicle and driver checking sequence and example no-quotes screen as a clearly labeled demo. Browser test navigation, timer cancellation, retry buttons and draft restoration. Actual vehicle/driver checks, server-side validation, quote service and genuine result handling remain outstanding.

- ◐ V39 Track the latest GoShorty temporary test-email attempt; a scoped retry endpoint remains in the backend, but its UI was removed at the user’s request (V40). The user reports receiving a live test email before the template update; our own tests used mock SMTP. Delivery events, durable outbox, exactly-once guarantees, final content and documents remain pending.

- ☑ V40 Remove the pictured temporary test-email panel from GoShorty policy details without changing the backend mail behavior. Frontend build and mocked desktop/320–390px browser checks passed. User will supply final email and documents separately.

- ◐ V41 Prepare the screenshot-based GoShorty email layout and dynamic fields; connected to GoShorty mail in V43. Actual insurer issuance/payment, approved breakdown, links and documents remain unverified.

- ☑ V42 Fix GoShorty policy save returning to read-only detail after success, with duplicate-click protection and clearer unknown/refresh-failure handling. Mocked desktop/mobile browser tests and frontend build pass; Cuvva behavior remains unchanged.

- ◐ V43 Connect GoShorty create/update email to the dynamic screenshot-based layout using the user-requested Cuvva fee formula. Mock SMTP, isolated Mongo/API and Cuvva backend tests pass. Real Gmail delivery and actual cover/payment are not verified; approved links/documents remain outstanding.

- ◐ V44 Request the original light GoShorty email palette in dark-mode Gmail using Google’s light-only metadata. MIME and isolated API tests pass; actual Gmail/device rendering and accessibility remain unverified.

- ◐ V45 Apply the user’s lavender screenshot reference to both email color schemes, with responsive sizing for the headline and policy details. Browser-mode layout and MIME tests pass; real Gmail/iPhone rendering remains unverified.

- ◐ V46 Prepare GoShorty London policy status and countdown calculations; GoShorty-only policy validation uses London instants. Customer policy feed and screenshot-based home screen remain pending. The standalone frontend clock groundwork is not included in the backend-only final ZIP.

- ◐ V47 GoShorty-only UK policy status and 20-day retention jobs, separate history and audit, isolated failure/concurrency tests; deployment verification and customer timer remain pending.

- ◐ V48 Recheck GoShorty vehicle history retention against Cuvva; test multiple historical policies, ownership isolation and accelerated cron callbacks. Production verification remains pending.

- ◐ V49 GoShorty signed-in home first part: owned policies, UK timer, scoped loyalty balance API and incident screens. Unshown incident steps, policy actions, other navigation and production validation remain pending.

## Development history

- 2026-11-30 — Added the first signed-in home and incident screens using the supplied references. User specified policies should stand in for quotes and requested a points collection/API. Tested with fabricated accounts, isolated MongoDB and browser tests; no real phone or production data.

- 2026-11-30 — Confirmed GoShorty retention preserves vehicle history before deletion, including policy counts and latest policy across live/archived records. Added an isolated accelerated real-cron test; no live production cron or database used.

- 2026-11-30 — Added independent GoShorty lifecycle cron and history archive, matching Cuvva status/retention conventions. Tested with disposable MongoDB, not production. UI and customer policy feed remain pending; automatic deletion requires verified backup and operator review.

- 2026-11-30 — Reviewed fresh GoShorty and Cuvva policy-time paths. Added GoShorty clock groundwork and London-time validation, tested across three process timezones and isolated API tests. No customer timer or production test yet; quote picker remains device-local.

- 2026-11-30 — User clarified the screenshots are their desired dark-mode reference and requested the same appearance in both modes. Retained Gmail light-only metadata and adjusted mobile email sizing; checked locally in light/dark Chromium without claiming live Gmail verification.

- 2026-11-30 — User reported the GoShorty email recolors in Gmail dark mode. Added Google-documented light-only metadata without changing email content or Cuvva. Real Gmail/mobile testing remains outstanding.

- 2026-11-30 — At the user’s explicit request, connected the GoShorty confirmation layout to the separate GoShorty create/update mail path. No insurer/payment verification exists and no live customer mail was sent in testing; the requested copy should not be treated as evidence of cover.

- 2026-11-30 — Investigated repeated GoShorty Save button: the edit query remained active after successful PATCH. Updated GoShorty-only navigation and tested success/error cases. Email remains unchanged; confirmation template is not connected because insurer issuance/payment is not established.

- 2026-11-30 — Prepared a standalone GoShorty confirmation-email layout from supplied screenshots. The current policy flow is not insurer-integrated; the confirmation layout is not connected to sending. User will provide attachments later.

- 2026-11-30 — Removed the temporary email panel and its manual-send button at the user’s request. Existing policy create/update email behavior remains; the user reports test email receipt. The requested final template and documents have not yet been supplied.

- 2026-11-30 — Investigated reported missing GoShorty email and added persistent attempt status, actionable safe diagnostics and explicit scoped retry. Deployed cause and real delivery remain unverified; no live mail or database accessed.

- 2026-11-30 — Fixed GoShorty policy vehicle lookup: selected GoShorty customer now enables the shared registration search, with a separate creator-scoped live-policy vehicle-history API. Isolated API and mocked desktop/mobile UI tests passed; deleted-policy history is not archived.
- 2026-11-30 — Built a preliminary, separate GoShorty administrative policy flow, project selector, references and placeholder Resend email; isolated tests pass. Not insurer-integrated or production-ready; GoShorty documents, history/retention, concurrency safeguards and exact deletion parity remain outstanding.
- 2026-11-30 — Added GoShorty creator-scoped Account Controls-style directory, detail, edit, status and confirmed customer deletion. Isolated API/auth tests and mocked desktop/mobile browser tests passed; GoShorty policy management remains unavailable, and ambiguous policy references block deletion.
- 2026-11-30 — Added GoShorty Customer-only sign-in against `goshorty_users`, screenshot-based generic failure dialog and separate server-side sessions. Cuvva-created GoShorty Customer authenticated in an isolated shared test database; no live user data accessed. Account UI, MFA, recovery, production rate limiting and security review remain outstanding. User separately reported creating a GoShorty user in their own test database.

- 2026-11-30 — Added explicit Cuvva/GoShorty Super Admin user creation, separate `goshorty_users` collection and creator-scoped read-only GoShorty list. Backend baseline and isolated Mongo/API tests, frontend build and mocked browser tests passed; no live database used. GoShorty login and policy integration remain unimplemented.

- 2026-11-30 — Removed Demo labels from vehicle and driver checking screens at the user’s request. These are visual simulations only and require real services or truthful disclosure before production.

- 2026-11-30 — Matched the example unavailable-quote page text to the supplied image without added labels. The example result is not an insurer response and must not be presented as a genuine decision in production.

- 2026-11-30 — Changed Try a Different Car to return to the home registration screen, removed separate demo-preview lines and retained compact demo identification. Mobile-sized browser tests confirmed home navigation, history and cover draft.

- 2026-11-30 — Replaced static checking preview with the supplied-video-based animated sequence and example no-quotes screen. Both screens disclose demo status; no real checks or quote requests are made. Lint/build, focused unit tests and isolated mobile-sized Chromium navigation tests passed.

- 2026-11-30 — Added checking-screen preview and removed Get Quotes blocking message. The preview makes no vehicle-check or quotation request and does not enforce cover validation; isolated mobile-sized browser checks passed.

- 2026-11-30 — Removed the inline start-time error message as requested; provisional future-start validation remains and produces a brief prompt only on submission.

- 2026-11-30 — Made the Terms & Conditions and Privacy Policy labels non-interactive while retaining their appearance. Approved legal documents and production consent/contract language remain outstanding.

- 2026-11-30 — Updated dates to follow device-local calendar and refresh when returning to the app, disabled SMS selection and cleared previously saved SMS selections. Unit and isolated Chromium tests covered device time zone and midnight rollover. Insurer time-zone and start rules remain unapproved.

- 2026-11-30 — Added cover details after the driver form. Eight focused tests, lint/build and isolated mobile-sized Chromium flow checks passed. Start window and business rules are provisional; no real quotation, policy, external communication or live integration was performed.

- 2026-11-30 — Raised quote input font sizes to 16px, scoped fixed-scale viewport and touch settings to the quote route, and checked client navigation, input and dropdown use in Chromium mobile emulation. No real mobile keyboard or installed PWA was tested.

- 2026-11-30 — Added date formatting and calendar validation, provisional GB/NI licence checks, Continue guidance, dropdown chevrons, and home recent-vehicle spacing and scrolling; four focused tests, lint/build, and isolated mobile-size browser checks passed.

- 2026-11-30 — Added the screenshot country-of-issue dropdown for EU/EEA and visible licence-duration choices for both EU/EEA and NI. Lint/build, two focused option tests, 26 isolated lookup tests and mobile-sized browser branch tests passed; no physical-device, live database, provider or policy issuance testing.

- 2026-11-30 — Added screenshot-based quote and driver draft UI with recent vehicles, manual address and camera-only screen. Lint/build and 26 existing isolated lookup tests passed; mobile-sized headless browser tests used a mocked lookup. Real devices, real provider integration, policy creation and insurer-approved rules remain unverified.

- 2026-11-30 — Added Cuvva-format automatic record reuse and shared-collection provider persistence. Explicit manual records still require RegCheck, unlike Cuvva’s recent-manual reuse. Validated lint, build and 26 isolated tests; no real user database, provider or policy-creation end-to-end test. Legacy client-origin markers remain a production trust risk.

- 2026-11-30 — User reported an existing Cuvva vehicle triggers exhausted-credit error. Review confirmed an existing vehicle is reused only if it has a valid GoShorty verification snapshot; Cuvva source indicators differ and can originate from clients. The provided screenshot does not show the entire document or establish its verification status.
- 2026-11-30 — User confirmed test MongoDB connected; RegCheck returned an unsuccessful HTTP response. Reviewed provider documentation and Cuvva fallback behavior; added optional authorized-account fallback and safe HTTP/credit diagnostics. Lint, build and 22 isolated tests passed; real RegCheck account and provider response remain unverified.
- 2026-11-30 — Added safe MongoDB startup status for Next.js dev/start, including error categories; 17 isolated tests, lint, build and a separate next dev startup check passed. User-side MongoDB and live RegCheck behavior remain unverified.
- 2026-11-30 — Investigated the reported generic lookup 503. Added non-secret stage/error classification and tested mocked provider-to-database flow and safe failure logs. The cause in the user's environment and a live provider response remain unverified.
- 2026-11-30 — Updated the MongoDB connection to support Cuvva-style URIs without a database name; verified default `test` and explicit database names using isolated MongoDB, plus lint/build and 11 lookup tests. No live database or provider credentials were used.
- 2026-11-30 — Implemented the GoShorty test-phase vehicle lookup in the existing Cuvva registry; verified locally using a mocked RegCheck provider, isolated MongoDB, the real API route and browser interactions. No live database, provider credentials or paid RegCheck request were used.
- 2026-11-30 — Initial source review and baseline checks. Cuvva backend test suite passed; GoShorty lint and build passed; Cuvva frontend build passed but its lint baseline has 176 errors and 7 warnings. Initial roadmap and tracker generated. No application code was changed or production connection made in this phase. Workspace clock reports a conflicting calendar date; time must be confirmed.

## Calculated checklist progress

- Overall: 38/218 completed (17.4%); 51 in progress; 125 pending; 4 blocked
- Initial analysis (section A): 11/14 completed (78.6%); 0 in progress; 3 pending; 0 blocked
- GoShorty work (sections B–L and current increment V): 26/129 completed (20.2%); 32 in progress; 68 pending; 3 blocked
- Cuvva compatibility and administration (sections O–R): 1/29 completed (3.4%); 12 in progress; 16 pending; 0 blocked
- Shared integration, security and final deployment (sections M, N, S, T): 0/46 completed (0.0%); 7 in progress; 38 pending; 1 blocked

Percentages count equally weighted checklist tasks, not project effort; completed source analysis and baseline checks must not be interpreted as implemented features.
