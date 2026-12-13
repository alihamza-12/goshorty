# Cuvva: GoShorty user creation increment

## Scope and collection

The Cuvva Super Admin Create user form now requires an explicit choice between Cuvva and GoShorty. Cuvva creation keeps using the existing `users` collection and existing route behavior (including legacy requests that omit `project`). The new GoShorty Customer and Sub Admin records use the same field validation and normalization style but are stored in the separate MongoDB collection `goshorty_users`, in the database configured for the Cuvva backend. No existing Cuvva user is copied or migrated. The GoShorty model clones the existing User schema and its password hashing hooks; it adds an immutable `project: "goshorty"` field. It does not add a project field to the existing Cuvva model or records.

Only an authenticated Cuvva Super Admin can create GoShorty accounts, and the server assigns `createdBy` from the authenticated Super Admin's ID; submitted creator and status values cannot override that. Customer and Sub Admin are the only permitted GoShorty roles. A password is required for GoShorty, with no Cuvva fallback password; supplied bcrypt-looking strings are rejected and passwords are hashed. GoShorty Customer sign-in was added in a later increment (see `GOSHORTY_CUSTOMER_LOGIN_INCREMENT.md`); GoShorty Sub Admin sign-in and GoShorty permissions/policies remain unavailable.

The original increment supplied a creator-scoped, read-only list. This was superseded by GoShorty customer sign-in and the GoShorty account-management increment; see `GOSHORTY_ACCOUNT_MANAGEMENT_INCREMENT.md` for current behavior. Existing Cuvva user and policy routes remain separate.

## API and behavior

- `POST /api/auth/register` supports optional `project: "cuvva"` or `"goshorty"`. An omitted value continues the legacy Cuvva path for existing clients. Invalid values are rejected. GoShorty creation is Super Admin-only; each account is assigned the authenticated creator. The Cuvva login and account routes still use only Cuvva `users`.
- `GET /api/management/goshorty-users?page=1` is Super Admin-only, scoped to `createdBy` equal to the authenticated Super Admin, limited to 50 records per page, and has a positive-field projection. The list is not the existing Cuvva user list.
- Existing Cuvva uniqueness remains untouched. GoShorty email and customer licence uniqueness are enforced **within `goshorty_users`**, using the cloned schema's unique indexes. The same email or licence can therefore exist separately in Cuvva and GoShorty. These are separate records, not linked accounts. If the same email and password are independently valid for a Cuvva account, Cuvva authentication can log in as that Cuvva account; it does not authenticate the GoShorty record. Identity collision policy must be reviewed before shared authentication is implemented.
- Existing Cuvva frontend customer creation still opens its Cuvva customer detail page. GoShorty creation stays on the form, since a Cuvva detail page must not be opened for a GoShorty ID.

## Deployment safeguards

Changes are source-only and were not deployed or connected to an existing database. Take a backup and use an authorized isolated test environment before deployment. Backend should be deployed before the updated frontend. On first connection Mongoose may create the new `goshorty_users` collection and its schema indexes; the database identity must be allowed to create them. Existing backend `config/database.js` sets `autoIndex: true`. Before admitting writes, verify the unique email index and the partial unique case-insensitive customer driving-licence index exist on the new collection and resolve any pre-existing data/index conflicts manually, without destructive index changes. `GoShortyUser.init()` is awaited before GoShorty creation; index/collection initialization failures prevent creation and should be investigated. Cuvva indexes and existing records are not migrated by this change.

The current GoShorty implementation does not create an AuditLog event; `createdBy` and timestamps identify the creator, but are not a full audit trail. Broader authorization, independent audit, validation rules, privacy/retention, secure credentials and production acceptance remain future work; see the subsequent customer-login increment for its specific token isolation and limitations. Existing Cuvva code logs customer `/me` cookies and development refresh cookies; this pre-existing credential-logging risk was not changed as part of this task and should be addressed separately before production. The existing Cuvva legacy registration path has a fallback password; the new GoShorty path does not.

## Evidence and reproducible test

- Cuvva backend's 11 existing test scripts passed.
- New HTTP/Mongo integration test passed against a newly spawned loopback-only in-memory MongoDB: creator spoofing, both roles, separate storage, password hashing, duplicate race/index enforcement, invalid input, missing/unauthorized roles, own-list scoping, sensitive-field exclusion, attempted Cuvva login/direct-ID/status/policy isolation, and unchanged legacy Cuvva creation.
- To run this optional test in an isolated development environment, install `mongodb-memory-server` as an uncommitted development-only dependency (the test downloads/starts a temporary local MongoDB binary), then run `node tests/goshortyUsers.integration.test.js`. Do not supply a production MongoDB URI or run `server.js`; the test creates its own local server.
- Cuvva frontend production build passed. Scoped ESLint on the new GoShorty list passed. Full Cuvva frontend lint remains at the pre-existing baseline of 176 errors and 7 warnings.
- Isolated browser tests with mocked API responses passed at 390px and 1280px, including explicit project choice, GoShorty Sub Admin and Customer, no Cuvva-detail redirect for GoShorty, Cuvva creation, and separate list.
- Real test/production database, actual deployment, real auth sessions in a deployed browser and real-device tests were not performed.
