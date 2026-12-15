import { defineConfig, devices } from "@playwright/test";

// E2E smoke tests. CI builds first, then this starts the production server on port 3100.
// Locally, point E2E_BASE_URL at a running server (for example `next dev`) to skip the start.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 990 } } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "npm run start -- -p 3100", url: baseURL, reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
