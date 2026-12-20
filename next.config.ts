import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the sandbox preview host to load Next.js development resources.
  allowedDevOrigins: ["*.e2b.app"],
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // PDFKit is CommonJS and must be loaded by Node unchanged in server routes.
  serverExternalPackages: ["pdfkit"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // Service worker must never be served stale.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/manifest.json",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ];
  },
};

export default nextConfig;
