# GoShorty policy documents (dynamic PDFs)

Generates the three GoShorty/KGM policy documents from a `GoShortyPolicy`
record and attaches them to the existing GoShorty confirmation email.

| Document | Filename | Pages |
|---|---|---|
| Schedule of Insurance | `Schedule.pdf` | 2 |
| Certificate of Motor Insurance | `Certificate.pdf` | 2 |
| Statement of Fact (Proposal) | `Proposal.pdf` | 2 |

Every value the customer supplied — name, address, occupation, registration,
dates/times, premium, excess, cover type, duration, page-2 endorsements — is
read from MongoDB on each send. Nothing is hard-coded per policy.

## How it is wired in

```
routes/goshortyPolicies.js  (create / PATCH / POST /:id/email)
        ↓
services/goShortyPolicyEmail.js      ← claims the send, loads customer + vehicle
        ↓  buildPolicyDocumentAttachments()
services/pdf/goshorty/index.js       ← generateGoShortyDocuments()
        ↓
services/pdf/goshorty/templates/{schedule,certificate,proposal}.js
        ↓  Buffers
utils/sendGoShortyEmail.js           ← attachments: [inline artwork, 3 × application/pdf]
```

Existing behaviour is preserved:

- the atomic per-policy send claim, stale-attempt handling and
  `emailDelivery` tracking in `GoShortyPolicy` are untouched;
- the SMTP transport (`smtp.resend.com`, `RESEND_goshortlyusers_API_KEY`,
  `GOSHORTY_EMAIL_FROM`) and the inline `goshorty-app-art` artwork stay as they are;
- the Cuvva models, routes and documents are not modified.

One deliberate safeguard: **if the documents cannot be generated, no email is
sent.** The attempt is recorded as `emailDelivery.status = 'failed'` with
`reason = 'document_generation_failed'`, so a confirmation never claims
documents that are not attached.

## Usage

```js
const { generateGoShortyDocuments } = require("./services/pdf/goshorty");

const docs = await generateGoShortyDocuments(policy, customer, vehicle);
// {
//   schedule:    { buffer: Buffer, filename: "Schedule.pdf",    contentType: "application/pdf" },
//   certificate: { buffer: Buffer, filename: "Certificate.pdf", contentType: "application/pdf" },
//   proposal:    { buffer: Buffer, filename: "Proposal.pdf", contentType: "application/pdf" },
// }
```

Options (all optional):

| Option | Default | Effect |
|---|---|---|
| `documents` | all three | Render a subset: `['certificate']` |
| `validate` | `true` | Throw `INVALID_POLICY_DOCUMENT_DATA` when required data is missing |
| `endorsements` | `NTP, XAD, XDO, XMV, XSH` | Any subset/order of the endorsement library |
| `permittedUse` | `business` | `'pleasure'` narrows certificate section 6 wording |
| `drivers` | `[]` | Extra named drivers in certificate section 5 |
| `excess` / `nonTraceableExcess` | `£<policy.excess>` | Override the printed excess amounts |

Streaming from a route (if you ever want the PDFs as downloads):

```js
const docs = await generateGoShortyDocuments(policy, customer, vehicle);
res.type("pdf").send(docs.certificate.buffer);
```

## Field mapping

`mapPolicy.js` is the only file that knows database field names.

| Document field | Source |
|---|---|
| Policy number | `GoShortyPolicy.policyNumber` |
| Document/issue date | `GoShortyPolicy.createdAt` |
| Premium | `GoShortyPolicy.premiumAmount` |
| Excess (table, endorsement text, declarations 5 & 6) | `GoShortyPolicy.excess` |
| Cover type | `GoShortyPolicy.coverageType` |
| Reason for cover / policy type | `GoShortyPolicy.policyType` |
| Start/expiry stamps, duration | `startDate` + `endDate` + `startTime` + `endTime` |
| Insured name | `GoShortyUser.fullName` |
| Address | `GoShortyUser.address` (line1, line2, city, county, postcode) |
| Email / phone / DOB | `GoShortyUser.email`, `.phone`, `.dateOfBirth` |
| Client reference (= broker ref) | `GoShortyUser.clientReference` |
| Vehicle reg / make / model | `Vehicle.registration`, `.make`, `.model`, `.variant` |
| Market value | `Vehicle.indicativeValue` |
| Occupation | `customer.occupation` → `GOSHORTY_PDF_OCCUPATION` → `"<policyType> - Private Car"` |

`GoShortyUser` has no occupation, licence-type or licence-length fields today, so
those fall back to the policy type / `Full UK` / blank. Add `occupation`,
`licenceType`, `licenceCountry` or `licenceIssuedDate` to the user schema and
they are picked up automatically — no template change needed.

## Environment variables

All optional; sensible defaults are shown.

```ini
GOSHORTY_PDF_UNDERWRITER_LABEL=   # blank = use policy.underwriter. Set KGM to print the KGM brand
GOSHORTY_PDF_OPERATOR=afl_webint
GOSHORTY_PDF_BROKERS_ID=1150
GOSHORTY_PDF_CDL_VERSION=1.19
GOSHORTY_PDF_CLIENT_CODE=BM
GOSHORTY_PDF_BROKER_NAME=GoShorty
GOSHORTY_PDF_ACCOUNT_NO=DA534
GOSHORTY_PDF_OCCUPATION=          # blank = "<policyType> - Private Car"
```

## Files added / changed

**Added**

```
services/pdf/goshorty/index.js               public API
services/pdf/goshorty/mapPolicy.js           DB → document data
services/pdf/goshorty/validate.js            required-field validation
services/pdf/goshorty/lib/layout.js          coordinates, wrapping, running head, watermark
services/pdf/goshorty/lib/content.js         static policy wording + endorsement library
services/pdf/goshorty/templates/schedule.js
services/pdf/goshorty/templates/certificate.js
services/pdf/goshorty/templates/proposal.js
public/pdf-assets/goshorty/kgm-logo.png      brand artwork (extracted from the originals)
public/pdf-assets/goshorty/goshorty-logo.png
public/pdf-assets/goshorty/be-on-your-way.png
public/pdf-assets/goshorty/signature.png
tests/goshortyPolicyDocuments.test.js        generation + attachment + failure-path test
```

**Changed**

```
services/goShortyPolicyEmail.js   loads full customer/vehicle, generates the PDFs,
                                  attaches them, records document_generation_failed
utils/sendGoShortyEmail.js        accepts a `documents` argument and appends the PDFs
                                  next to the inline artwork; advertises attachments
                                  only when present
tests/goshortyMail.test.js        asserts the email-only path still carries no PDFs
```

No dependency changes: the documents use the `pdfkit@0.19` already in
`package.json`.

## Tests

```bash
node tests/goshortyPolicyDocuments.test.js   # generation, mapping, attachments, failure path
node tests/goshortyMail.test.js
node tests/goshortyEmailDarkMode.test.js
```

`goshortyPolicyDocuments.test.js` stubs SMTP and the Mongoose models only — it
verifies real PDF bytes, that all three PDFs are attached as
`content: Buffer` / `contentType: application/pdf`, that a £750-excess policy
prints £750, that unknown endorsement codes are dropped, and that missing
customer data blocks the email.
