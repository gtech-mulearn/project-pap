import { defineConfig, devices } from "@playwright/test";

// E2E tests: the production build (run `npm run build` first) against the mock API in e2e/mock-api, never a real one.
// Both servers are always started here: a server already on the port could be another app, or use a real API.
const port = Number(process.env.E2E_PORT ?? 3100);
const mockPort = port + 1;
const baseURL = `http://localhost:${port}`;
export const MOCK_API_ORIGIN = `http://127.0.0.1:${mockPort}`;

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    // The browser, too, reaches only this machine.
    launchOptions: { args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 990 } } }],
  webServer: [
    {
      command: `node e2e/mock-api/server.mjs ${mockPort}`,
      url: `${MOCK_API_ORIGIN}/__status`,
      reuseExistingServer: false,
    },
    {
      command: `node node_modules/next/dist/bin/next start -p ${port}`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        PAP_API_BASE_URL: `${MOCK_API_ORIGIN}/api/v1`,
        NODE_OPTIONS: "--import ./e2e/mock-api/block-network.mjs",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
