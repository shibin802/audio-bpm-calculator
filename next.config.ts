import type { NextConfig } from "next";
import { readFileSync } from "node:fs";

// Static metadata is baked in before Worker vars exist. Prefer the bound
// production domain if the build still supplies the old Worker address.
if (process.env.NEXT_PUBLIC_BUILD_ENV === "production") {
  const vars = readFileSync("wrangler.toml", "utf8").split("[env.production.vars]")[1]?.split(/^\s*\[/m)[0];
  const bound = vars?.match(/^NEXT_PUBLIC_SITE_URL\s*=\s*"([^"]+)"/m)?.[1];
  const supplied = process.env.NEXT_PUBLIC_SITE_URL;
  if (bound && (!supplied || /\.workers\.dev\/?$/i.test(supplied))) {
    process.env.NEXT_PUBLIC_SITE_URL = new URL(bound).origin;
  }
}

const nextConfig: NextConfig = {
  output: "export",
  distDir: "dist",
  // Route contracts and canonical URLs are normalized to a trailing slash by
  // the engine, so the exported file layout has to match them exactly.
  trailingSlash: true,
  turbopack: {
    root: process.cwd(),
    resolveAlias: { "@eshaz/web-worker": "@eshaz/web-worker/cjs/browser.js" },
  },
  experimental: {
    cpus: 2,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
