# GoShorty policy test-email fix

> **Later change:** The GoShorty layout has since been connected to the GoShorty mail path. See `GOSHORTY_CONFIRMATION_EMAIL_LAYOUT.md` for current behavior and limitations.

> **Later UI change:** The user asked to remove the pictured test-email panel. The panel, displayed attempt status and manual retry button described in the original instructions below are no longer available on the policy page. The backend tracking and scoped retry endpoint remain unchanged; creation and policy updates still attempt the temporary email. The user reported receiving a real test email. Final email content and attachments have not yet been supplied.

## Diagnosis and limits

The code saved a GoShorty policy before a best-effort SMTP attempt. Previously missing configuration and failures were easily overlooked and no durable attempt status or resend button existed. `app.js` loads the backend's `.env`, not `.env.goshorty.example`. The example contains a blank key and a placeholder sender. The workspace has no deployed environment or Resend account access, so the actual cause of the reported empty dashboard is **not established**. An empty dashboard alone cannot distinguish missing environment variables, failed authentication, sender rejection, network failure, or a different account. No live email was sent in testing.

A previously supplied verified-domain screenshot showed `client.zavoryn.tech`, while the requested placeholder sender uses `client.xavoryn.tech`. These are different domains. A verified domain does not authorize a differently spelled domain. Confirm the exact sender domain and API key belong to the same Resend account. Don't assume either domain is currently verified.

## Deploy and configure

Apply this incremental ZIP on top of the preceding GoShorty policy-management and policy-vehicle updates. Deploy the changed Cuvva **backend and frontend** according to your normal process; restart the backend after environment changes. No migration or automatic email backfill runs. Configure the actual deployed backend environment (or its existing backend `.env`), not just the example file:

```
RESEND_goshortlyusers_API_KEY=<your-private-Resend-key>
GOSHORTY_EMAIL_FROM=<sender-address-at-the-exact-verified-domain>
```

Use a Resend key with permission to send for the correct account/domain. The requested placeholder is `godhortly@client.xavoryn.tech`; use it only if that exact domain is verified in that account, or configure an approved sender on the actual verified domain. Keep secrets out of source control and screenshots; do not paste the key into chat. Network access from the backend to `smtp.resend.com:465` is needed. The SMTP username is `resend` and the password is the separate GoShorty key. Cuvva's email settings and transport remain unchanged.

1. In GoShorty Policies, open the **existing** policy. Confirm the currently displayed GoShorty customer email; correct it in Account Controls if needed.
2. Review Resend activity for that recipient/account first. Existing policies have unknown past status. Click **Send test email**, read the duplicate warning, and confirm. The server retrieves the current customer address itself; the client cannot choose a recipient. No email is sent just by opening a policy.
3. The screen shows only the latest tracked attempt, including missing configuration, rejection, unknown result or provider acceptance. Reopen to see the persisted status. `Accepted by Resend` is not proof of delivery, let alone inbox placement. Check Resend events, spam and suppression/bounce records. Dashboard/account/domain settings determine real results.
4. If a result is unknown or an attempt appears stuck, inspect Resend before retrying: the provider may already have accepted it. A stale in-progress attempt (over two minutes) is first changed to unknown on a button press; a second deliberate press is needed to send again. The lock reduces concurrent duplicate submissions but is not a durable queue or an exactly-once guarantee. Failure to save tracking state or a process/network interruption can leave outcomes uncertain. No automatic retry occurs.

Creation and policy edits still attempt the temporary message, as before. The latest status may replace an earlier status, including on an edit; it is not a complete audit trail. Sending uses a temporary non-certificate text only, without policy documents, pending the approved template and attachments. The policy is an administrative prototype, not insurer-issued cover. Delivery webhooks, final documents, durable outbox, production observability and stronger idempotency remain future work.

## Verification

Backend SMTP is mocked; tests cover missing settings, authentication, domain/recipient rejection, timeout uncertainty, provider acceptance and no attachments. Disposable loopback Mongo/API tests cover old records, persisted result, changed current customer address, role/creator isolation, rejection of supplied recipient, concurrent requests and stale attempt recovery. The original mocked Chromium checks covered confirmation, legacy state and retry at desktop, 390px and 320px; the updated UI regression checks that the panel is absent while policy content remains. Existing backend suite and frontend build passed. These tests do not verify the deployed server, live Resend credentials, DNS, real delivery or inbox placement.
