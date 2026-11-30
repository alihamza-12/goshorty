/**
 * Service worker endpoint.
 *
 * - `next dev`  → serves a no-op passthrough worker (so the app is
 *   installable in dev without caching stale HMR assets).
 * - production  → serves the real worker from service-worker.js
 *   (offline fallback, cache strategy, push stubs).
 */

const DEV_PASSTHROUGH_SW = `
/* GoShortly dev service worker (passthrough — no caching) */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
`;

export async function GET(): Promise<Response> {
  let body = DEV_PASSTHROUGH_SW;

  if (process.env.NODE_ENV === "production") {
    try {
      const { readFileSync } = await import("node:fs");
      const path = await import("node:path");
      body = readFileSync(path.join(process.cwd(), "service-worker.js"), "utf8");
    } catch (err) {
      console.warn("[pwa] could not read service-worker.js:", err);
    }
  }

  return new Response(body, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
