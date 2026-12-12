# Quote and driver UI increment

The quote screen follows a successful lookup and uses the existing lookup endpoint. Recent successfully looked-up vehicles (up to 20) are stored in browser localStorage and selecting one checks it again through the endpoint. Registrations are therefore visible to other users of the same browser profile; this is not an authenticated history. Clearing browser storage removes them.

Quote choices and manually entered driver details are saved in sessionStorage to retain the draft within the current tab. They are not submitted to the server and no quote or policy is created. Driver data, including a licence number and address, is sensitive and available to scripts running on the same origin; this is a prototype, not an appropriate production policy-data store without a privacy/security review. Closing the tab normally clears sessionStorage; browser session restore may retain it. Avoid real personal information during testing.

The screenshots do not specify every option or business rule. Some choices, including the lowest vehicle value range and licence-duration ranges, are provisional. The EU/EEA view uses the options visible in the user's supplied designs; future screens remain unspecified. Manual address entry is used; there is no postcode lookup provider. The licence screen requests camera access but does not photograph or read documents. Torch availability depends on browser and device capabilities; it reports when unsupported. The occupation list is searchable and has Other; the source and licence are documented in `src/data/OCCUPATIONS-LICENSE.md`. It is not an insurer-approved UK occupation list or a complete list of every job worldwide. Brand marks are text approximations, not supplied official logo assets.

The final driver Continue retains the draft and opens the Cover details screen. The on-screen form enables based on basic completeness, date validity and provisional GB/NI licence format checks; this is not insurer eligibility or comprehensive licence validation. No production policy must be issued from these provisional controls without approved rules, backend validation, secure storage, privacy review and end-to-end testing.

## NI and EU/EEA dropdown update

The EU/EEA country-of-issue dropdown contains the 36 entries visible in the supplied screenshots. The shared NI/EU/EEA licence-duration dropdown includes the visible labels through “Over 8 years”. The screenshots do not establish whether the source list continues below that point. These UI choices are not a verified insurer eligibility list. Old draft values not present in the new choices require reselection. No server-side policy validation has been added.

## Driver validation, dropdown icons, and recent vehicle layout

- Date of birth formats digits as DD/MM/YYYY during entry and rejects impossible dates, dates before 1900 and future dates. No insurer age eligibility rules are implied.
- GB uses 5 surname characters, six digits with a possible encoded month/day, then two initials/9 and three alphanumeric check characters. NI uses eight digits. These are format checks only: they do not confirm a real licence, verify name/date consistency, calculate check digits, or confirm eligibility. EU/EEA licence numbers only receive a basic non-empty check; formats vary by issuing country. No backend policy validation is implemented.
- The form reports which items remain incomplete. Continue stores the session draft and opens Cover details; it does not issue a quote or policy.
- Dropdown chevrons rotate on open and use the supplied grey hover/press treatment. Home recent vehicles scroll horizontally; spacing reacts to card height to avoid the scan button overlapping the card. Ford previews use the separately included mark. Other manufacturers still use a text approximation; exact multi-brand logos are not included.
- Ford SVG: [Wikimedia Commons, Ford logo flat.svg](https://commons.wikimedia.org/wiki/File:Ford_logo_flat.svg), Ford Motor Company, 2017 annual report. Commons identifies this simple logo as public domain in the US; trademark rights and jurisdiction-specific restrictions may apply. Obtain permission/legal clearance for production use as appropriate.
- Four focused automated tests, lint, production build and isolated Chromium checks at 390×844 and 320×568 passed. Physical iOS/Android, actual licence verification, live provider and production eligibility remain unverified.

## Quote form mobile zoom update

Quote text controls use at least a 16px font to address iOS automatic focus magnification; their existing boxes remain the same size. The quote route requests initial and maximum scale 1 with user scaling disabled and permits pan-x/pan-y scrolling, as requested. This deliberately restricts pinch zoom on supporting browsers and can make the screen harder to use for people who need magnification. Browser and accessibility settings may override the restriction, so completely preventing every zoom gesture is not guaranteed. Other routes retain their existing viewport settings.

The production build, lint and four focused tests passed. A mobile-sized Chromium test checked home-to-quote navigation, viewport metadata, computed field font sizes, focus, date input, occupation search, NI dropdown and Continue. Desktop emulation does not reproduce the native iOS/Android keyboard or all installed-PWA behaviour: check on real devices before claiming the zoom issue is fully resolved. The native keyboard may still pan/scroll the page to expose a focused control; that is distinct from zooming.

## Cover details UI

Driver Continue now opens the supplied Cover details design. The UI includes the screenshot-visible 1–23 hours, 1–28 days and 1–4 weeks, duration presets, immediate/scheduled start, contact fields, optional marketing choices, and an extra-driver choice. The 28-date start window is provisional, based on the supplied visible list (today through 27 days later); the screenshot does not prove that the source list ends there. Scheduled time uses quarter hours in the device’s local time zone; invalid, past and ambiguous clock-change times are blocked. Final insurer time, duration and eligibility rules have not been supplied.

Get Quotes retains the session draft and opens the video-based animated checking-screen preview; it does not validate all cover details or contact data before opening that preview. No quote, policy, email, SMS or additional vehicle check is produced or sent. Selecting Yes for an extra driver is retained, but its details screen and requirements were not supplied. The screenshot terms/privacy labels are non-interactive at the user’s request; approved documents and URLs are not supplied and no agreement should be inferred. Marketing boxes default unticked; By Email is selectable and By SMS is disabled and cannot be ticked, as requested. Previously saved SMS ticks are cleared. Their wording, third-party identities, consent capture/withdrawal and privacy requirements need legal review before production (see ICO electronic marketing guidance). No consent is transmitted to a service.

The additional contact fields and choices are stored in sessionStorage with the other draft data for this prototype, not an approved production data store. Avoid real personal data. The screen retains the quote-route zoom restrictions and does not establish physical-device or keyboard compatibility. Production build, lint, eight focused tests and a mobile-sized Chromium flow test passed; real devices and actual insurer services remain unverified.

### Dynamic device dates and SMS control

The date list is generated from the device’s local calendar date and advances every day; the screenshot dates are examples, not fixed data. It refreshes while open and on focus, page-show or return to the app, and the standalone future-start validation helper remains available but is not enforced when opening the checking-screen preview. An old selected date that falls outside the rolling window must be reselected. Date/time behavior depends on the device clock and time-zone settings; the insurer’s authoritative time-zone and start rules still require approval. The 28-day range remains provisional. By SMS is unavailable and cannot be ticked; By Email remains selectable. No marketing consent is sent. Isolated Chromium tested local midnight rollover and both controls, including an older draft with SMS selected. Real mobile devices remain unverified.

### Legal labels

Terms & Conditions and Privacy Policy are underlined text only, not clickable or keyboard-focusable. No document links or agreement collection are implemented; approved legal documents and production consent/contract wording remain outstanding.

### Start-time message

The inline start-time error and the submission error are hidden as requested. Get Quotes currently opens the checking-screen preview without enforcing start-time validation; production validation must be implemented before any real request.

### Vehicle checking screen preview

Get Quotes saves the current session draft and opens the supplied Checking Vehicle Information screen. Its car illustration is derived from the supplied screenshot; the pre-existing background and three active progress marks are retained. Back returns to the form with the saved values. The checking sequence has no visible demo label, as requested; no additional check or quotation request is sent. The visual-only sequence now animates the vehicle scan, switches to a driver illustration, then opens an example no-quotes screen; no vehicle or driver check, insurer communication or actual quotation occurs. The timings are visual approximations of the supplied video, not the duration or outcome of a real request.

The requested transition is available even for incomplete or invalid cover information, including missing start time or extra-driver details. No such input is submitted; comprehensive approved server-side validation and actual extra-driver/quote flows are mandatory before connecting this to a live service. Isolated Chromium tests passed at 320, 375 and 390px widths for transition, notice, progress and back restoration; physical-device testing remains outstanding.

### Animated checking and example unavailable screen

The user-supplied video was used as the visual reference for the vehicle and driver scan sequence, the approximate transition timing and example no-quotes screen. Cropped illustrations are derived from that supplied video. The checking screens and example result have no demo labels at the user’s request and do not disclose that the service is unconnected; it must not be deployed as a genuine quote decision. Existing background and earlier screens were not redesigned. The fourth progress marker activates on the example result. The two retry buttons navigate to the home registration screen and Cover details respectively; Back from checking or result returns to Cover details. The saved session draft is retained. Timers are cancelled when leaving the checking screen. Reduced-motion preferences suppress the decorative scan/ring animation.

The sample result is not based on user data or any real insurer response, and no vehicle or driver check is performed. Get Quotes opens the demo even with incomplete data; approved backend validation, actual quote request and true response handling are required before live use. Lint/build and nine focused tests passed; isolated Chromium tests covered the sequence, timer cancellation, disclosure, both retry buttons and draft restoration at 320, 375 and 390px widths. Real iOS and Android testing remains outstanding.

### Retry navigation and demo labels

Try a Different Car now returns to the home registration screen rather than the quote-flow Change Vehicle page; recent vehicle history and session draft are retained and the startup animation does not replay. Change your chosen cover still returns to Cover details. The separate demo-preview notice lines were removed as requested. The checking screens and example result use only the screenshot text and may be mistaken for actual checks or an actual decision, so it must not be used in production without a real response or a clear disclosure. No insurer response, quote request or additional check is performed. Isolated Chromium tests passed navigation, preserved values and notices at three mobile widths.

### Example result copy

The example no-quotes page reproduces the supplied screenshot text and has no demo label or extra text, as requested. The screen is not an actual insurer decision: no quote request is sent and the cause stated by the example copy is not established. This screenshot-only result must not be presented to real customers as a genuine outcome. Integrate a real service and use actual response-based language, or add a clear disclosure, before production.

### Checking-screen labels

The two Demo labels on the vehicle and driver checking screens were removed as requested. These remain visual simulations: no checks or quotation requests are performed. Their wording and the unlabelled example result are not suitable to present as genuine checks or an insurer decision; before production, connect real services and show truthful status or add a clear disclosure.
