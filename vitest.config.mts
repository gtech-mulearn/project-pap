import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Unit tests (npm test): pure functions in src/, tests next to the code as *.test.ts. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
