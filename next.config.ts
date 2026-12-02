import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

// `next dev` memakai binding lokal (D1, R2, ASSETS) dari konfigurasi Wrangler
// yang dihasilkan Sites, supaya perilakunya sama dengan hasil deploy.
initOpenNextCloudflareForDev({ configPath: "./freebuff.wrangler.jsonc" });

const nextConfig: NextConfig = {
  cacheComponents: true,
  allowedDevOrigins: [
    "6d1kf40k6x-3002.agent37.app",
    "pv-866c49bcb256-a37l-fe431d09-defa-4131-bad8-44fc885f54cf.freebuff.site",
  ],
  // Service worker harus selalu dicek ulang supaya versi baru cepat aktif.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
