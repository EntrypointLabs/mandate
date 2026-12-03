import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// The approved landing is a generated static page. Serve it whenever it has been built, including in local dev.
const hostedLanding = process.env.MANDATE_HOSTED_LANDING === "1" || existsSync("public/mandate-preview/index.html");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // A restored build cache can keep an older globals.css body, shipping pages without their styles.
  experimental: { turbopackFileSystemCacheForBuild: false },
  async rewrites() {
    return {
      beforeFiles: hostedLanding
        ? [{ source: "/", destination: "/mandate-preview/index.html" }]
        : [],
    };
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
