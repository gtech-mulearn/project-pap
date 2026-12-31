import { readFileSync } from "node:fs";
import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  // Emit a self-contained server in .next/standalone (only the node_modules
  // actually used), so the Docker runtime image stays small.
  output: "standalone",
  poweredByHeader: false,
  // The sitemap's parts sit at the site root (lib/sitemap-parts.ts), where no route folder can have a name like this (#231).
  rewrites: async () => [{ source: "/sitemap-:part(\\w+).xml", destination: "/sitemap/:part.xml" }],
  // On every page and /api/* answer (#109).
  headers: async () => [
    { source: "/:path*", headers: SECURITY_HEADERS },
    // A stored staff file keeps the API's own, stricter policy, which the rule above would replace (#194).
    { source: "/api/staff/documents/:id/file", headers: [{ key: "Content-Security-Policy", value: "sandbox" }] },
  ],
  // Crawlers get canonical and hreflang links in <head> (#50): Next streams metadata into <body>, where search engines
  // ignore them. Visitors keep streaming, so the loading screen is not held back. This is Next's own list plus Googlebot.
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i,
  // A changed patch must rebuild what it patches (#177): webpack takes a package as unchanged while its version is the
  // same, so a build with an older cache shipped React without its fix. Remove this together with the patch.
  webpack: (config) => {
    if (config.cache) config.cache.version += readFileSync("patches/next+15.5.31.patch", "utf8");
    return config;
  },
  experimental: {
    webpackBuildWorker: true, // Next's default, which a `webpack` setting would turn off
    // shadcn/ui imports from the "radix-ui" umbrella package; without this, every page that renders one primitive
    // (e.g. Button's Slot in the header pill) ships the whole Radix library to the browser (+80 kB).
    optimizePackageImports: ["radix-ui"],
    // Styled 404 for unknown URLs (src/app/global-not-found.tsx); the app has two root layouts.
    globalNotFound: true,
  },
};

export default nextConfig;
