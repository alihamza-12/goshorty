# Quote-checking UI and licence length

Apply after the previous GoShorty session, loader and licence-input updates, then rebuild/restart. No Cuvva, database, RegCheck or environment configuration changes are included.

After Get Quotes, both guest and signed-in flows display the original illustrated vehicle-scanning and driver-checking sequence, followed by the existing No quotes available screen. The green spinner remains for ordinary asynchronous loading; it does not replace that sequence. Checking and result screens use a taller background curve based on the supplied video. The checking sequence is the existing visual-only simulation and does not submit a quote or perform an actual insurer/driver check.

For UK licences, Continue requires exactly 5, 6 and 5 characters in the three boxes. Short or long fields prevent continuing; a length-only message is displayed. No surname, date encoding, initials, character-pattern or authenticity checks are applied to the licence number. Values are uppercased as before. NI and EU/EEA input behavior is unchanged; other driver requirements still apply. The length rule does not confirm a real licence or insurer eligibility.

Build, TypeScript and focused ESLint passed. Synthetic browser tests covered both guest and authenticated quote flows, under- and over-length in each UK field, correctly sized values previously rejected by format rules, the vehicle and driver animations, no-quotes result and Back destination. Loader, session, quote-profile and account/guest quote regression tests also passed. No live provider, production database or real customer data was used.
