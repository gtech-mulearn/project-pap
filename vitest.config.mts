import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Tests (npm test), next to the code: pure functions as *.test.ts (node), components as *.test.tsx (jsdom).
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next swaps this in itself; the tests run outside Next.
      "server-only": fileURLToPath(new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url)),
    },
  },
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "node",
    env: { PAP_API_BASE_URL: "https://api.example.org/api/v1" },
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
