# 🚀 GoShorty

> **Start with [START-HERE.md](START-HERE.md)** for the current complete-project setup, latest behaviour, and security notes. Some descriptions below are historical.

**GoShorty** — a responsive, installable **Progressive Web App (PWA)** built with **Next.js 16** (App Router), **React 19**, and **Tailwind CSS 4**.

> The home screen follows the supplied reference. Button destinations and plate scanning are placeholders until their flows are specified. The startup animation follows the supplied reference video.

---

## ✨ What's included (PWA)

| Piece | Where | Status |
|---|---|---|
| Web app manifest | `public/manifest.json` | ✅ name, icons, standalone display, theme colour |
| App icons (192 / 512 / maskable / apple-touch / favicon) | `public/icons/` + `src/app/favicon.ico` | ✅ GS icon (Android + iPhone) |
| Service worker | `service-worker.js` (production) | ✅ offline page, cache strategy, push stubs |
| SW endpoint | `src/app/sw.js/route.ts` | ✅ no-op worker in dev, full worker in prod |
| SW registration | `src/components/PwaRegister.tsx` | ✅ auto-registers on load |
| Offline fallback page | `src/app/offline/page.tsx` | ✅ |
| PWA meta tags | `src/app/layout.tsx` | ✅ theme-color, apple-web-app, viewport-fit, OG/Twitter |
| API base URL | `.env.local` → `NEXT_PUBLIC_API_BASE_URL` | ✅ defaults to `http://localhost:3000` |

---

## 🧰 Getting started

```bash
npm install
npm run dev
```

Open **http://localhost:3001** 🎉

> The dev server runs on **port 3001** so it never clashes with the Express backend on **port 3000**.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with HMR → http://localhost:3001 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build on http://localhost:3001 |
| `npm run lint` | ESLint |

---

## 🔌 Backend (API)

Point the app at your backend by editing `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=http://localhost:3001
```

Use the ready-made client in `src/lib/api.ts`:

```ts
import { api } from "@/lib/api";

const data = await api.get("/api/some-endpoint");
const created = await api.post("/api/some-endpoint", { name: "x" });
```

Cookies are sent with every request (`credentials: "include"`).

---

## 📱 Testing the PWA

1. `npm run build && npm run start` (the **full** service worker only runs in production).
2. Open http://localhost:3001 in Chrome/Edge → address-bar **install icon** → *Install app*.
3. Or Chrome Android / Safari iOS → **Add to Home Screen**.
4. Kill the server and reload → the **offline page** appears (app shell was cached).

In `npm run dev` the service worker is a deliberate no-op so it never serves stale dev assets — manifest, icons, and meta tags still work.

---

## 📂 Project structure

```
goshorty/
├── service-worker.js           # Production service worker (offline + push stubs)
├── .env.local                  # NEXT_PUBLIC_API_BASE_URL etc.
├── public/
│   ├── icons/                  # PWA icons (GS icon, all sizes)
│   ├── manifest.json           # Web app manifest
│   └── og-image.png            # Social preview image
├── src/
│   ├── app/
│   │   ├── layout.tsx          # PWA metadata + viewport + SW register
│   │   ├── page.tsx            # Startup transition and home screen
│   │   ├── offline/page.tsx    # Offline fallback
│   │   ├── sw.js/route.ts      # /sw.js endpoint (dev vs prod)
│   │   ├── favicon.ico
│   │   └── globals.css         # Tailwind + safe-area helpers
│   ├── components/
│   │   ├── HomeScreen.tsx      # Home screen and placeholder actions
│   │   ├── SplashScreen.tsx    # Startup animation
│   │   ├── PwaRegister.tsx     # Service worker registration
│   │   └── OfflineView.tsx     # Offline page UI
│   └── lib/
│       └── api.ts              # API client (base URL from env)
├── next.config.ts              # SW/manifest cache headers
└── package.json
```

---

## 🔜 Next steps (coming later)

- [x] Add startup animation based on the supplied video
- [ ] Wire actual functionality / routes / auth
- [ ] Connect push notifications to the backend (worker stubs already in `service-worker.js`)

## Vehicle lookup — test database setup

This phase adds a same-origin Next.js server endpoint, `POST /api/vehicle-lookup`, for GoShorty. It does **not** start or change Cuvva's Express server. It uses the existing Cuvva `vehicles` collection in the configured **test database**; it does not create another vehicle collection. The separate `goshorty_lookup_locks` collection stores operational lookup leases only, not vehicle records. The MongoDB account needs permission to read `users` and to read/write `vehicles` and the lock collection, including listing the vehicle indexes. Use least privilege; do not point this phase at production.

1. Run `npm install` (or `npm ci` with the included lockfile).
2. Copy `.env.local.example` to `.env.local` if you do not already have one. If you already have `.env.local`, **add only the missing settings**; do not overwrite existing settings.
3. In `.env.local`, set:
   - `MONGODB_URI`: the MongoDB connection string using the same format as Cuvva. When the URI omits a database name, MongoDB uses its default `test` database; an explicit database name in the URI is honored. Confirm the target database is the intended non-production database before running any lookups. Obtain the real value from secure configuration, not from this repository.
   - `REGCHECK_USERNAME`: your RegCheck account username. This is used only by the server. Do not prefix it with `NEXT_PUBLIC_` or commit it.
   - `VEHICLE_REGISTRY_OWNER_ID`: the MongoDB ObjectId of an existing active Cuvva Super Admin or Sub Admin **in that test database**. Cuvva requires each new vehicle to have an owner; new GoShorty-created vehicles are associated with this account and may appear in that administrator's Cuvva vehicle lists. Ask the database owner to identify the correct account. No new administrator is created. Existing vehicle records do not need this setting to be reverified.
4. Ensure Cuvva's existing `vehicles` collection has a non-sparse, non-partial **unique index on `registration`**. The lookup refuses to create a new vehicle without it and does not create or change indexes automatically. Ask the database owner to inspect indexes and resolve duplicates before any approved index operation.
5. Start locally with `npm run dev`. For deployment, configure the same variables on the server and run a Node.js-compatible Next.js deployment (`npm run build` and `npm start`); a purely static export cannot run the API.

**Behavior:** Continue, the inline arrow and Enter call the server. The server normalizes the registration and checks the existing `vehicles` registry. It reuses a valid GoShorty snapshot or a complete Cuvva automatic record (`lookupSource: "regcheck"` or nonempty `regCheckData`), unless the record is explicitly marked manual. Cuvva’s markers can be supplied by an administrator and are not independent provider proof; this compatibility is for testing, not a production trust guarantee. Otherwise it calls RegCheck from the server, validates the result, and saves both Cuvva vehicle fields and a verified snapshot before returning a minimal public result. Existing ownership and object IDs are preserved, but vehicle fields are refreshed. The current success/error dialog is temporary until the requested screens are provided.

**Limitations and safety:** The existing Cuvva UI does not yet consume the GoShorty verification snapshot; two-way sharing remains a later integration task. Cuvva's existing lookup does not participate in GoShorty's lock, so simultaneous calls made by Cuvva and GoShorty can still spend multiple provider credits. Cuvva's existing unique index protects exact registrations, not every possible legacy spacing/case variant; ambiguous existing matches are rejected, but complete cross-app duplicate prevention needs a coordinated normalized-index plan and Cuvva changes. A small per-process request limit is included for local testing, but distributed production abuse protection, provider quotas, authentication and a security review are required before production use. Existing verified snapshots have no automatic expiration; agree a refresh policy before release.

Run `npm run build && npm run test:vehicle-lookup` for the isolated lookup/API tests. These start an ephemeral local MongoDB and mock the provider; the first run may download a MongoDB test binary. No live database or paid RegCheck request is needed. Real credentials, network permissions and a live RegCheck response must still be tested by an authorized operator in the test environment.
