# GoShorty policy timing groundwork

> Subsequent update: a GoShorty-only status and retention lifecycle is now included. See `GOSHORTY_POLICY_LIFECYCLE.md` for current behavior and deployment precautions.

This increment prepares the next logged-in home screen; it does not add a visible timer or a customer policy API. The screenshots and the selection behavior for customers with multiple policies are still needed. No GoShorty UI, Cuvva frontend, Cuvva policy helper, Cuvva worker or email code was changed.

GoShorty policy dates represent UTC-midnight calendar dates; their HH:mm values represent Europe/London wall time, not device or server local time. The GoShorty admin API validates and checks overlap using London instants and rejects nonexistent spring-forward wall times. Existing invalid rows with the same customer/vehicle are treated conservatively as potential conflicts. Fall-back repeated times follow the existing Cuvva conversion's selected occurrence; that data model cannot distinguish both occurrences.

`src/lib/policy/london-time.ts` prepares a pure clock for the later UI. It mirrors Cuvva status rules: Upcoming before the start, Active from the start through the entire stored end minute, and Expired starting at the next minute; Cancelled is terminal. Remaining time is calculated from an absolute instant rather than decrementing a counter. Incomplete/invalid data returns no derived status instead of pretending coverage exists. The timer depends on the device clock being accurate; timezone differences alone do not affect it.

The existing GoShorty admin API derives statuses on each read. The Cuvva status cron only updates the Cuvva policy collection; it does not update stored GoShorty status fields. The eventual authenticated customer API should derive its own fresh status and enforce customer ownership, rather than trusting the stored field. This increment does not introduce a new background job or change persisted status retroactively.

Separately, the existing quote-start picker uses the device's local timezone; it was not changed because this task concerns the after-login policy timer. It should be addressed separately if UK-time quote selection is required.

## Verification

Local tests compare the clock to Cuvva rules in GMT/BST, boundary seconds, DST gap and fold, overnight and cancellation, with the process timezone set separately to Asia/Karachi, Europe/London and America/New_York. GoShorty policy API integration ran with disposable loopback MongoDB and a mocked mail transport; no live database or live email used. Baseline backend suite, GoShorty mail tests, TypeScript after Next type generation and focused lint passed. A running countdown, real phone, deployed app, customer endpoint and live end-to-end policy transitions have not yet been tested.
