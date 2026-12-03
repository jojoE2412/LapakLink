import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: path.resolve(process.cwd(), ".."),
    resolveAlias: {
      "node-telegram-bot-api": "./lapaklink-web/node_modules/node-telegram-bot-api",
      axios: "./lapaklink-web/node_modules/axios",
      "@supabase/supabase-js": "./lapaklink-web/node_modules/@supabase/supabase-js",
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
