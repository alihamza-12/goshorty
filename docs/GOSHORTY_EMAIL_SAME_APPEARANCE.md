# GoShorty email: same reference appearance in both modes

The user clarified that the supplied lavender screenshots show the desired **dark-mode reference**, and that the same appearance is wanted in both device modes. This update keeps one GoShorty email template and its lavender background, rather than designing separate light and dark versions. It retains the Google-documented `light only` metadata introduced in the prior increment, which requests that supported Gmail mobile Google accounts do not recolor the email in dark mode.

The mobile email headline, introductory copy, policy details and side padding are adjusted toward the screenshot proportions. In an ordinary browser at 320–390 px the title now occupies two lines and policy numbers fit without horizontal overflow. Desktop inline defaults are retained. Dynamic values, wording, recipients, backend email behavior and Cuvva's template are not changed. Some screenshot details still require supplied document files and approved link destinations; these were not invented.

## Deployment and validation

Apply this ZIP on top of `GoShorty-dynamic-policy-email-update.zip` (it includes the previous light-only metadata in the replaced template), deploy and restart the backend. Already-delivered mail does not change. Open a **newly sent** message in Gmail with a Google account in both device modes. Creating or updating a policy triggers an email, so use an authorized recipient.

Offline Chromium tests compared the output in browser light and dark color schemes at 320, 375, 390 and 1280 px: colors, content and geometry match between those browser modes, mobile headline wraps into two lines, and no page overflow is present. MIME-generation tests verify light-only metadata and dynamic values; mocked GoShorty API/SMTP and the existing Cuvva backend suite pass. This is not an actual Gmail/iOS dark-mode emulator. Gmail and other email clients may apply their own transforms, strip head styles on forwarded/quoted messages, ignore media queries or render differently, particularly for non-Google accounts. No real Gmail or physical phone was tested. The reference's white text on lavender has limited contrast, so verify readability on a device.

No actual insurer issuance or payment integration, approved full documents, or approved destinations were added. Existing account and policy limitations remain documented in `GOSHORTY_CONFIRMATION_EMAIL_LAYOUT.md`.
