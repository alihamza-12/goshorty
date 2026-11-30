import Link from "next/link";

const FEATURES = [
  {
    title: "Installable",
    text: "Works like a native app — install it from your browser and launch it from your home screen.",
    icon: "📱",
  },
  {
    title: "Offline ready",
    text: "A smart service worker keeps the app shell cached so you keep seeing content without a connection.",
    icon: "📶",
  },
  {
    title: "Fully responsive",
    text: "Built mobile-first with Tailwind CSS — looks sharp on phones, tablets, and desktops.",
    icon: "💻",
  },
  {
    title: "API connected",
    text: "Wired to the GoShortly backend through a single API base URL you can change in .env.local.",
    icon: "🔌",
  },
  {
    title: "Fast by default",
    text: "Next.js App Router with server components and Turbopack for instant feedback in development.",
    icon: "⚡",
  },
  {
    title: "Dark mode aware",
    text: "Theme colours and icons adapt to the user's system preference automatically.",
    icon: "🌙",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      {/* Header — sticky, collapses gracefully on small screens */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/80 backdrop-blur-md dark:border-white/10 dark:bg-neutral-950/80">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={32} height={32} className="rounded-lg" />
            <span className="text-base font-bold tracking-tight sm:text-lg">GoShortly</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-neutral-600 dark:text-neutral-400 sm:flex">
            <a href="#features" className="transition hover:text-[#7B5CFA]">
              Features
            </a>
            <a href="#install" className="transition hover:text-[#7B5CFA]">
              Install
            </a>
            <a href="#api" className="transition hover:text-[#7B5CFA]">
              API
            </a>
          </nav>
          <a
            href="#install"
            className="rounded-full bg-[#7B5CFA] px-4 py-2 text-xs font-semibold text-white shadow-sm transition active:scale-95 sm:text-sm"
          >
            Get the app
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#7B5CFA]/10 via-transparent to-transparent" />
          <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 py-16 text-center sm:py-24">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-512.png"
              alt="GoShortly logo"
              width={96}
              height={96}
              className="rounded-3xl shadow-xl shadow-[#7B5CFA]/30 sm:h-28 sm:w-28"
            />
            <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
              Everything, <span className="text-[#7B5CFA]">short</span> and simple.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-neutral-500 dark:text-neutral-400 sm:text-lg">
              GoShortly is a progressive web app — installable, offline-capable,
              and responsive on every screen. UI and features are landing next.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href="#install"
                className="rounded-full bg-[#7B5CFA] px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#7B5CFA]/30 transition hover:brightness-110 active:scale-95 sm:text-base"
              >
                Install GoShortly
              </a>
              <a
                href="#features"
                className="rounded-full border border-neutral-200 px-8 py-3.5 text-sm font-semibold transition hover:border-[#7B5CFA] hover:text-[#7B5CFA] active:scale-95 sm:text-base dark:border-neutral-700"
              >
                Explore features
              </a>
            </div>
          </div>
        </section>

        {/* Features — responsive grid: 1 → 2 → 3 columns */}
        <section id="features" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">Built as a real PWA</h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-sm text-neutral-500 dark:text-neutral-400 sm:text-base">
            Everything below is already configured — no extra setup needed.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:shadow-md hover:shadow-[#7B5CFA]/10 dark:border-white/10 dark:bg-neutral-900 sm:p-6"
              >
                <div className="text-3xl">{f.icon}</div>
                <h3 className="mt-3 text-base font-semibold sm:text-lg">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
                  {f.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Install instructions */}
        <section id="install" className="bg-[#7B5CFA] text-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <h2 className="text-center text-2xl font-bold sm:text-3xl">Install the app</h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div className="rounded-2xl bg-white/10 p-5 sm:p-6">
                <div className="text-sm font-bold uppercase tracking-wide text-white/70">Android / Chrome</div>
                <p className="mt-2 text-sm leading-relaxed text-white/90">
                  Open the ⋮ menu → <strong>Add to Home screen</strong> (or
                  <strong> Install app</strong>). GoShortly installs with its own
                  icon and opens standalone.
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 sm:p-6">
                <div className="text-sm font-bold uppercase tracking-wide text-white/70">iPhone / Safari</div>
                <p className="mt-2 text-sm leading-relaxed text-white/90">
                  Tap the <strong>Share</strong> button →{" "}
                  <strong>Add to Home Screen</strong>. It runs full-screen with
                  no browser chrome.
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-5 sm:p-6">
                <div className="text-sm font-bold uppercase tracking-wide text-white/70">Desktop</div>
                <p className="mt-2 text-sm leading-relaxed text-white/90">
                  Chrome / Edge show an <strong>install icon</strong> in the
                  address bar. Click it to run GoShortly in its own window.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* API config note */}
        <section id="api" className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="rounded-2xl border border-black/5 bg-neutral-50 p-6 dark:border-white/10 dark:bg-neutral-900 sm:p-8">
            <h2 className="text-xl font-bold sm:text-2xl">Backend connection</h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400 sm:text-base">
              The API base URL is read from{" "}
              <code className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs font-mono dark:bg-neutral-800">
                .env.local
              </code>{" "}
              as{" "}
              <code className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs font-mono dark:bg-neutral-800">
                NEXT_PUBLIC_API_BASE_URL
              </code>{" "}
              (defaults to{" "}
              <code className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs font-mono dark:bg-neutral-800">
                http://localhost:3000
              </code>
              , where the Express backend runs). Requests use the helper in{" "}
              <code className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs font-mono dark:bg-neutral-800">
                src/lib/api.ts
              </code>
              .
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/5 py-8 dark:border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 px-4 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={24} height={24} className="rounded-md" />
            <span className="text-sm font-semibold">GoShortly</span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            PWA-ready Next.js starter · 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
