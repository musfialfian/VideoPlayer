import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  allowedDevOrigins: [
    "6d1kf40k6x-3002.agent37.app",
    "pv-866c49bcb256-a37l-fe431d09-defa-4131-bad8-44fc885f54cf.freebuff.site",
  ],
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
