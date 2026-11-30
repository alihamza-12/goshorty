# 🚀 GoShortly

**GoShortly** — a responsive, installable **Progressive Web App (PWA)** built with **Next.js 16** (App Router), **React 19**, and **Tailwind CSS 4**.

> Scaffolded to mirror the Cuvva frontend/backend setup (`cuvva-frontend` + `cuvva-backend`): same API contract, same PWA behaviour, clean slate for the UI and features you add next.

---

## ✨ What's included (PWA)

| Piece | Where | Status |
|---|---|---|
| Web app manifest | `public/manifest.json` | ✅ name, icons, standalone display, theme colour |
| App icons (192 / 512 / maskable / apple-touch / favicon) | `public/icons/` + `src/app/favicon.ico` | ✅ light + dark variants |
| Service worker | `service-worker.js` (production) | ✅ offline page, cache strategy, push stubs |
| SW endpoint | `src/app/sw.js/route.ts` | ✅ no-op worker in dev, full worker in prod |
| SW registration | `src/components/PwaRegister.tsx` | ✅ auto-registers on load |
| Offline fallback page | `src/app/offline/page.tsx` | ✅ |
| PWA meta tags | `src/app/layout.tsx` | ✅ theme-color, apple-web-app, viewport-fit, OG/Twitter |
| Responsive layout | `src/app/page.tsx` | ✅ mobile-first, 1 → 2 → 3 column grids |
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

Point the app at the GoShortly / Cuvva backend by editing `.env.local`:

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

Cookies are sent with every request (`credentials: "include"`), matching the original Cuvva `httpClient`.

**Running the backend?** Start it separately (from `cuvva-backend`):

```bash
cd ../cuvva-backend
npm install
npm run dev        # Express on http://localhost:3000
```

If your backend enforces CORS, add the frontend origin to its `CORS_ORIGIN` env:

```env
CORS_ORIGIN=http://localhost:3001
```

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
goshortly/
├── service-worker.js           # Production service worker (offline + push stubs)
├── .env.local                  # NEXT_PUBLIC_API_BASE_URL etc.
├── public/
│   ├── icons/                  # PWA icons (generated)
│   ├── manifest.json           # Web app manifest
│   └── og-image.png            # Social preview image
├── src/
│   ├── app/
│   │   ├── layout.tsx          # PWA metadata + viewport + SW register
│   │   ├── page.tsx            # Responsive landing page (placeholder UI)
│   │   ├── offline/page.tsx    # Offline fallback
│   │   ├── sw.js/route.ts      # /sw.js endpoint (dev vs prod)
│   │   ├── favicon.ico
│   │   └── globals.css         # Tailwind + safe-area helpers
│   ├── components/
│   │   └── PwaRegister.tsx     # Service worker registration
│   └── lib/
│       └── api.ts              # API client (base URL from env)
├── next.config.ts              # SW/manifest cache headers
└── package.json
```

---

## 🔜 Next steps (coming later)

- [ ] Replace the placeholder landing page with the real UI
- [ ] Wire actual functionality / routes / auth
- [ ] Connect push notifications to the backend (worker stubs already in `service-worker.js`)
