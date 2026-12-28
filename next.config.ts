import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained server in .next/standalone (only the node_modules
  // actually used), so the Docker runtime image stays small.
  output: "standalone",
  experimental: {
    // shadcn/ui imports from the "radix-ui" umbrella package; without this, every page that renders one primitive
    // (e.g. Button's Slot in the header pill) ships the whole Radix library to the browser (+80 kB).
    optimizePackageImports: ["radix-ui"],
    // Styled 404 for unknown URLs (src/app/global-not-found.tsx); the app has two root layouts.
    globalNotFound: true,
  },
};

export default nextConfig;
