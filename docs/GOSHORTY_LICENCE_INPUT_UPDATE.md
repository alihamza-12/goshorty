# Licence-number input update

Apply this incremental update after the previous GoShorty quote/session updates, then rebuild and restart GoShorty.

The driver-details screen requires the UK licence boxes to contain exactly 5, 6 and 5 characters before Continue. It does not validate character patterns, dates encoded in a licence number, authenticity or insurer eligibility. The counters show the current lengths; overlong entries must be shortened. NI and EU/EEA licence-number input behavior remains unchanged by this update. Inputs continue to display uppercase. Other required fields, date-of-birth checks, licence-duration and EU/EEA country selections are unchanged.

Saved licence numbers can prefill the existing form without the old strict character/date-pattern check. The existing eight-digit NI layout detection remains; other stored values use the form's default UK layout because the customer profile does not include an issuing country. Users can change the issuing country. This does not verify a licence or insurer eligibility; any future insurer or server integration may have its own requirements.

TypeScript, focused ESLint, production build, synthetic UK/NI/EU browser tests, stored-profile tests, and prior signed-in/guest quote and session tests passed. No real customer data or live provider was used.
