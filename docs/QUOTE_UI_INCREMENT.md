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

Get Quotes retains the session draft and opens the screenshot-based checking-screen preview; it does not validate all cover details or contact data before opening that preview. No quote, policy, email, SMS or additional vehicle check is produced or sent. Selecting Yes for an extra driver is retained, but its details screen and requirements were not supplied. The screenshot terms/privacy labels are non-interactive at the user’s request; approved documents and URLs are not supplied and no agreement should be inferred. Marketing boxes default unticked; By Email is selectable and By SMS is disabled and cannot be ticked, as requested. Previously saved SMS ticks are cleared. Their wording, third-party identities, consent capture/withdrawal and privacy requirements need legal review before production (see ICO electronic marketing guidance). No consent is transmitted to a service.

The additional contact fields and choices are stored in sessionStorage with the other draft data for this prototype, not an approved production data store. Avoid real personal data. The screen retains the quote-route zoom restrictions and does not establish physical-device or keyboard compatibility. Production build, lint, eight focused tests and a mobile-sized Chromium flow test passed; real devices and actual insurer services remain unverified.

### Dynamic device dates and SMS control

The date list is generated from the device’s local calendar date and advances every day; the screenshot dates are examples, not fixed data. It refreshes while open and on focus, page-show or return to the app, and the standalone future-start validation helper remains available but is not enforced when opening the checking-screen preview. An old selected date that falls outside the rolling window must be reselected. Date/time behavior depends on the device clock and time-zone settings; the insurer’s authoritative time-zone and start rules still require approval. The 28-day range remains provisional. By SMS is unavailable and cannot be ticked; By Email remains selectable. No marketing consent is sent. Isolated Chromium tested local midnight rollover and both controls, including an older draft with SMS selected. Real mobile devices remain unverified.

### Legal labels

Terms & Conditions and Privacy Policy are underlined text only, not clickable or keyboard-focusable. No document links or agreement collection are implemented; approved legal documents and production consent/contract wording remain outstanding.

### Start-time message

The inline start-time error and the submission error are hidden as requested. Get Quotes currently opens the checking-screen preview without enforcing start-time validation; production validation must be implemented before any real request.

### Vehicle checking screen preview

Get Quotes saves the current session draft and opens the supplied Checking Vehicle Information screen. Its car illustration is derived from the supplied screenshot; the pre-existing background and three active progress marks are retained. Back returns to the form with the saved values. A visible preview notice states that no additional check or quotation request has been sent. This is a static visual screen: no invented duration, completion, transition, vehicle check, insurer communication or results.

The requested transition is available even for incomplete or invalid cover information, including missing start time or extra-driver details. No such input is submitted; comprehensive approved server-side validation and actual extra-driver/quote flows are mandatory before connecting this to a live service. Isolated Chromium tests passed at 320, 375 and 390px widths for transition, notice, progress and back restoration; physical-device testing remains outstanding.
