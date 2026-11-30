"use client";

export default function OfflineView() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[#1C1E2B] px-6 text-center text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icons/icon-192.png"
        alt="GoShorty"
        width={96}
        height={96}
        className="rounded-[24px] shadow-lg"
      />
      <div className="space-y-2">
        <h1 className="text-2xl font-bold sm:text-3xl">You are offline</h1>
        <p className="max-w-sm text-sm text-white/60 sm:text-base">
          It looks like you lost your connection. Check your network and try
          again — your app will reconnect automatically.
        </p>
      </div>
      <button
        onClick={() => window.location.reload()}
        className="rounded-full bg-white px-8 py-3 text-sm font-semibold text-[#1C1E2B] shadow-lg transition active:scale-95 sm:text-base"
      >
        Try again
      </button>
    </main>
  );
}
