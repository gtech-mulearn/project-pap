import type { NextConfig } from "next";

/**
 * What a page may load. Report-only for now: the browser logs what the policy would block and blocks nothing.
 * Next and the loading screen use inline scripts and styles; photos come from the API's media server.
 */
const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Emit a self-contained server in .next/standalone (only the node_modules
  // actually used), so the Docker runtime image stays small.
  output: "standalone",
  poweredByHeader: false,
  // On every page and /api/* answer (#109).
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy-Report-Only", value: contentPolicy },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
  // Crawlers get canonical and hreflang links in <head> (#50): Next streams metadata into <body>, where search engines
  // ignore them. Visitors keep streaming, so the loading screen is not held back. This is Next's own list plus Googlebot.
  htmlLimitedBots:
    /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i,
  experimental: {
    // shadcn/ui imports from the "radix-ui" umbrella package; without this, every page that renders one primitive
    // (e.g. Button's Slot in the header pill) ships the whole Radix library to the browser (+80 kB).
    optimizePackageImports: ["radix-ui"],
    // Styled 404 for unknown URLs (src/app/global-not-found.tsx); the app has two root layouts.
    globalNotFound: true,
  },
};

export default nextConfig;
