# GoShorty policy lifecycle and retention

## Scope

This changed-files update includes the necessary GoShorty backend London-time validation, policy lifecycle, and customer–vehicle history retention. It touches GoShorty policy routes/history plus backend startup wiring. It does not change the Cuvva status or retention jobs, the Cuvva frontend, or the GoShorty UI. A logged-in GoShorty customer policy API and visible countdown remain future work.

- All policy start/end values are interpreted as Europe/London calendar dates and wall times, regardless of the server's timezone. Status follows Cuvva: upcoming before start; active from start through the full end minute; expired thereafter; cancelled remains cancelled. DST spring gaps are rejected for new/edited policies. An autumn repeated local time has two possible instants; the existing date+time data has no offset, so the same occurrence as Cuvva's converter is used. For old same-date overnight rows, GoShorty rolls the London calendar date (not a fixed 24 hours) to avoid a DST error.
- The GoShorty status worker evaluates non-cancelled policies on startup and every 15 seconds. It updates only `goshorty_policies` with `project: goshorty`, using an optimistic snapshot check to avoid overwriting an admin edit. API responses derive fresh status. Invalid windows are skipped. There is no guarantee of exact background timing if the process is down; restart triggers status refresh.
- The separate GoShorty retention sweep runs at 00:00, 06:00, 12:00 and 18:00 London time. It defaults to **20 elapsed 24-hour days** after the end-minute's last millisecond, then deletes on the next scheduled sweep, not precisely at that instant. `POLICY_RETENTION_DAYS` overrides the default as with Cuvva; an invalid/nonpositive value disables GoShorty retention rather than deleting. Cuvva's existing cleaner is unchanged.
- Like Cuvva, cancelled policies can be removed once their **scheduled end** is old enough. Active, upcoming and unparseable policies are skipped. The process must be running for scheduled jobs to execute.
- Before deletion, a separate GoShorty history row preserves the customer-to-vehicle relationship; an audit attempt is written before deletion and marked successful afterward. If history or audit fails, the policy is retained. Per-policy archive IDs, snapshot-checked deletion and read-time deduplication protect against retries and concurrent edits. The archive is not a full policy backup. An audit may remain marked unsuccessful if the process crashes after deletion but before the audit completion update. A retained archive for an unsuccessful attempt is excluded while that policy is still live.
- Cuvva `policies`, Cuvva customer-vehicle history, Cuvva notification deliveries and Cuvva files are not touched by the GoShorty sweep. No GoShorty push notifications or customer UI are added.

## Deployment and risk

**Automatic deletion is destructive.** Once deployed, previously expired GoShorty rows that are already beyond retention become eligible at the next scheduled sweep. Before deployment, make a verified database backup and inspect `POLICY_RETENTION_DAYS`. The included archive preserves vehicle links, not entire policy documents. To inspect counts without modifying records, deliberately run the following in the backend environment against the intended database, before deploying/running the new job:

```sh
node scripts/dryRunGoShortyRetention.js
```

The script uses the backend's `MONGODB_URI`, disables automatic index creation, and requests a read-only sweep; it reports counts, not customer details. The MongoDB account must have read access. Do not paste credentials into the shell history or share them. It does not start `server.js` or schedule jobs. Review errors and verify the target database before proceeding.

The ZIP contains only new or updated files, organized by project-relative paths. It is intended to be overlaid on the fresh `main` revisions listed in `README-FIRST.txt`; it is not a complete repository. Keep existing secrets, other project files and persistent data; do not delete or replace whole project directories. Install dependencies with each project's `npm ci`, build as appropriate, deploy, and restart the backend process that runs `server.js`. Inspect startup logs for `[goshorty-cron]` and monitor `[goshorty-status]` / `[goshorty-retention]` errors. Multiple server instances schedule their own jobs; optimistic checks and idempotent archive rows prevent double-deletion/counting, but no distributed scheduler/transaction or production-scale load test was performed.

## Verification

Tested in disposable loopback MongoDB, with fake data only, at Asia/Karachi, Europe/London and America/New_York process timezones. Tests cover winter/summer, DST gap and overnight transition, exact retention boundary, cancelled/active/upcoming, stale statuses, invalid records, dry run, archive/audit failure, concurrent edit, competing sweeps, history deduplication, multiple old policies per vehicle, latest-policy data and Cuvva/project isolation. Cron registration is mocked and verified; actual cron callbacks were also tested at an accelerated one-second schedule against disposable MongoDB. Existing backend suite, GoShorty policy/user and email attachment integration tests, GoShorty build and focused TypeScript/lint passed. No production database, real SMTP, real customer, production cron runtime, deployed server, or physical device was tested; deployment-specific behavior and database backups must be verified by the operator.
