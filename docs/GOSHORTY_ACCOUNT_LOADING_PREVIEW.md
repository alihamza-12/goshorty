# Account loading preview

Apply these project-relative files over the previously installed visible-UI green-spinner update, then rebuild and restart the app. No backend changes or new configuration are required.

While account data is pending, a non-interactive preview shows the account header, quote search, GoShare banner, background and navigation. The preview is dimmed while the existing green spinner stays clear. It contains no customer, vehicle, policy or loyalty data. Once the verified response arrives, the preview is removed and the real account screen renders normally. In particular, the quote search and GoShare banner remain hidden on the loaded account screen when an active or upcoming policy exists. The original startup animation and other page loaders are unchanged.

Production build, TypeScript, focused lint and browser tests passed using synthetic responses. Browser tests covered delayed account data, inert controls, absence of personal data, active-policy visibility rules and 320px, 425px and desktop widths.
