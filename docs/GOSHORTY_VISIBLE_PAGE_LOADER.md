# Visible page while data loads

Apply these replacement files over the previously installed `GoShorty-simple-page-green-loader-update.zip` project, preserving the folder paths. Rebuild and restart the Next.js app; use a fresh browser reload after deployment. No Cuvva backend changes or new environment settings are needed.

The original full-refresh startup remains. While essential API/session data is pending, the account and quote screens render their layout and background without private or invented data, with the existing small green spinner and no dark scrim or shimmer. The public home layout also remains visible during session checking. Account/quote loading controls are inert until the needed data and session are verified. While vehicle lookup or sign-in is pending, the existing screen stays visible with the spinner. Local, data-independent quote steps do not force a spinner. API errors stop the spinner and allow retry; the account and quote layouts remain visible behind their error message.

Account policy-dependent sections and recent vehicles are deliberately withheld until the server confirms the account, rather than displaying another customer's data or guessing whether a policy is active. The illustrated vehicle/driver checking sequence and the original refresh animation remain unchanged. A browser with unavailable assets, JavaScript disabled, or a lost connection before the app has loaded cannot be guaranteed to render the app shell.

Validated with a production build, TypeScript, focused ESLint and browser tests using synthetic delayed responses, error/retry, session checks, sign-in and vehicle waits, reduced motion, navigation and policy/licence regressions. No live provider or customer data was used.
