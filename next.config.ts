import type { NextConfig } from "next";

/**
 * One codebase, two apps (trust zones, rule 10): the public site, and the staff console on its own hostname.
 * The console's routes (src/app/admin, src/app/api/staff) are named *.console.tsx / *.console.ts, so the public
 * build (the default) leaves them out entirely, and `PAP_APP=console` builds only them.
 */
const isConsole = process.env.PAP_APP === "console";

const nextConfig: NextConfig = {
  pageExtensions: isConsole ? ["console.tsx", "console.ts"] : ["tsx", "ts", "jsx", "js"],
  // The console has no home page of its own: its hostname opens the console.
  ...(isConsole && { redirects: async () => [{ source: "/", destination: "/admin", permanent: false }] }),
  // The public pages' typed routes (PageProps<"/browse">) do not exist in the console build; `npm run typecheck`
  // (the public build's routes) type-checks every file, the console's included.
  ...(isConsole && { typescript: { ignoreBuildErrors: true } }),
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
