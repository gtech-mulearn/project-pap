import { rmSync } from "node:fs";
import { MOCK_API_ORIGIN } from "../playwright.config";

/** Runs once the mock API and the app are up; the function it returns runs after the last test. */
export default function globalSetup() {
  // API answers Next saved in an earlier run would hide a changed fixture or a mock that is down.
  rmSync(".next/cache/fetch-cache", { recursive: true, force: true });

  return async () => {
    const response = await fetch(`${MOCK_API_ORIGIN}/__status`).catch(() => {
      throw new Error(`The mock API at ${MOCK_API_ORIGIN} stopped during the tests, so their results do not count.`);
    });
    const { unhandled } = (await response.json()) as { unhandled: string[] };
    if (unhandled.length > 0) {
      throw new Error(`The mock API has no fixture for these requests (e2e/mock-api/fixtures.json):\n${unhandled.join("\n")}`);
    }
  };
}
