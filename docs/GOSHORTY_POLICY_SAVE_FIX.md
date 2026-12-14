# GoShorty policy save screen fix

> **Later change:** The GoShorty layout has since been connected to the GoShorty mail path. See `GOSHORTY_CONFIRMATION_EMAIL_LAYOUT.md` for current behavior and limitations.

Apply this incremental frontend change on top of the previously delivered GoShorty policy and panel-removal updates, then rebuild/deploy the Cuvva frontend. No backend code or environment settings are changed.

On a successful GoShorty policy update, the screen now leaves edit mode, shows the returned saved policy, and displays the update result on the detail page. A local lock prevents duplicate clicks while the request is pending. If the server reports an error, edit mode stays open. If the network result is unknown, the user is asked to refresh and inspect the policy before retrying. If PATCH succeeded but fetching the saved record fails, the screen says the policy was saved rather than falsely reporting a failed save. Cuvva's existing update behavior is unchanged.

**Email is not changed by this update:** the GoShorty backend still sends its existing temporary message on create/update. The screenshot-based confirmation renderer previously supplied is offline and not connected to that mail path. The existing GoShorty policy records do not establish insurer-issued cover or payment. The screenshot text states that cover and payment are confirmed, so it needs an authoritative issuance/payment source and approved wording before it can responsibly be sent to customers. The user is planning to provide attachments; none are included here. No automatic sending was enabled or disabled in this increment.

Frontend build and isolated mocked Chromium UI checks passed at desktop and 320/390px. Tests cover successful exit from edit, double submit, explicit server failure, uncertain network outcome, post-save refresh failure, and unchanged Cuvva UI behavior. No live database or email was used.
