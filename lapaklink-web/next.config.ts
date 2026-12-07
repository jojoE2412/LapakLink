import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: path.resolve(process.cwd(), ".."),
    resolveAlias: {
      "node-telegram-bot-api": "./node_modules/node-telegram-bot-api",
      axios: "./node_modules/axios",
      qrcode: "./node_modules/qrcode",
      "@supabase/supabase-js": "./node_modules/@supabase/supabase-js",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
