# Vehicle lookup: MongoDB startup check

GoShorty now checks its MongoDB connection when the Next.js Node server starts. Configure `MONGODB_URI`, `REGCHECK_USERNAME`, and `VEHICLE_REGISTRY_OWNER_ID` in the project-root `.env.local` (not `.env.local.example`) and restart `npm run dev`. The values keep the existing variable names. Do not send or commit secrets. If the MongoDB URI has no database name, the driver uses `test`, as with Cuvva; confirm it is the intended test database before use.

Expected server terminal messages:

```
[database] Checking MongoDB connection...
[database] Connected to MongoDB. Database: test
```

Or, on failure:

```
[database] Connection failed. Code: <code>
```

No connection string, password, server address or raw database error is printed. The server remains available on connection failure; a later vehicle lookup retries. The initial connection may take about eight seconds when the database cannot be reached. A successful connection does not by itself prove that a database account can read/write the relevant collections, that the RegCheck account is configured, or that a vehicle lookup succeeds.

Common codes:

- `DATABASE_NOT_CONFIGURED`: the server has not loaded a usable `MONGODB_URI`; check the project-root `.env.local`, not the example template, and restart. Ensure the URI is plain text, not a Markdown link.
- `MONGO_URI`: invalid URI syntax/options; verify the Atlas connection string and percent-encode any reserved characters in credentials.
- `MONGO_AUTH`: database user authentication failed; verify the database user's credentials and authentication source in Atlas, without sharing credentials.
- `MONGO_PERMISSION`: database user lacks permission; check its assigned roles for the test database.
- `MONGO_DNS`: DNS lookup failed; verify DNS/SRV resolution for the Atlas hostname.
- `MONGO_NETWORK`, `MONGO_CONNECTION`: the database server could not be reached or selected; check the Atlas project IP access list, outbound network access and database availability. These categories do not prove a specific cause.
- `MONGO_TLS`: check TLS and certificates on the machine.
- `MONGO_UNKNOWN`: the error did not match a known safe category; further investigation is needed.

When a search fails after MongoDB connects, check the sanitized `[vehicle-lookup] stage=... code=...` line in the terminal. A new vehicle needs the configured ID of an existing active Cuvva administrator and the existing unique registration index. GoShorty checks the Cuvva `vehicles` collection first and can reuse a complete Cuvva automatic record or a valid GoShorty verified snapshot. Explicit manual rows need provider verification. Legacy Cuvva markers can be client-supplied, so this compatibility is not independent verification; review trust before production. Otherwise GoShorty asks RegCheck and saves Cuvva-format vehicle data and a verified snapshot before returning it. A terminal line says `source=database` or `source=regcheck` without logging the plate. Cuvva itself does not consume the snapshot.

Tests use an isolated MongoDB and mocked RegCheck. A successful real test-database connection and a real provider lookup are still required before this is considered verified in your environment. Do not point test code at Cuvva production, and rotate any credentials that have been shared.
