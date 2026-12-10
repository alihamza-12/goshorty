# RegCheck vehicle lookup

GoShorty queries the Cuvva `vehicles` collection first. It reuses a valid `goShortyVerifiedLookup` snapshot or a complete Cuvva automatic record (`lookupSource: regcheck` or nonempty `regCheckData`), but an explicitly manual record is not accepted by the legacy rule. Cuvva’s markers can be client-supplied and are not independently trusted proof. Otherwise it calls the server-side RegCheck UK `Check` endpoint, validates the reply, and saves both Cuvva-format fields and the verified snapshot before returning it. Existing vehicle ownership and IDs are preserved, but vehicle data may be refreshed. For a new vehicle, the existing owner/index requirements still apply. Cuvva does not read the GoShorty snapshot itself.

## Configuration

Keep your current `REGCHECK_USERNAME` in `.env.local`. You can optionally provide additional *authorized* RegCheck usernames in priority order:

```
REGCHECK_USERNAME=YOUR_PRIMARY_REGCHECK_USERNAME
REGCHECK_USERNAMES=YOUR_SECOND_USERNAME,YOUR_THIRD_USERNAME
```

The optional `REGCHECK_USERNAMES` setting is not required for a single account. Only configure accounts you are authorized to use. Values are server-side; never put real usernames or other credentials into tracked examples or chat. Restart `npm run dev` after changing configuration. The first account is always tried first. Duplicate usernames are ignored; at most four are used. On 401, 403, or 429 the next explicitly configured account may be tried; on a 5xx response the server checks the failed account's credit balance and tries a fallback only when the balance is known to be zero. It does not retry another account for an ambiguous 5xx, unknown balance, network failure or timeout: this reduces risk of unnecessary paid duplicate calls. The credit balance endpoint may be unavailable or return an ambiguous response, in which case its status is `unknown`.

## Diagnostics

The terminal prints only safe fixed values, never the account username, registration, provider URL or upstream response body. For example:

```
[regcheck] httpStatus=500 creditStatus=zero
[vehicle-lookup] stage=vehicle-lookup code=PROVIDER_CREDITS_EXHAUSTED
```

- `creditStatus=zero`: RegCheck's balance endpoint reported no available credits. Check the authorized account and top up or use another explicitly configured account.
- `creditStatus=available` or `unknown` with `httpStatus=500`: the provider rejected the request, but this alone does not establish whether the registration is unknown, account settings are incorrect or the provider is having trouble. Do not repeatedly retry and do not assume the car is invalid. Verify the account, settings and provider status.
- `httpStatus=401` or `403`: request rejected; check authorized username and any provider IP restriction.
- `httpStatus=429`: provider rate limit; wait and review account configuration.
- `PROVIDER_UNAVAILABLE`: the server could not complete the request; check network access and provider availability.

RegCheck's reference identifies `YY07XHH` as its UK sample registration and says each country has a free test number plate. Verify the current provider terms and account before testing. In this application a successful lookup may insert or update a record in the configured test MongoDB database, so only use the intended test environment. Never put actual credentials into a ticket or a chat message.

The code has only been tested with mock RegCheck responses; the real account's credentials, credit balance, service response and provider's current test-plate pricing were not independently verified. MongoDB connection success does not prove RegCheck is configured correctly.
