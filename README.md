# 🚀 GoShorty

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
