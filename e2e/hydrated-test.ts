import { test as base, type Page } from "@playwright/test";

/** Waits until React has attached its handlers to every button: a click before that is lost, and the test fails. */
export async function waitForHydration(page: Page) {
  await page.waitForFunction(() =>
    [...document.querySelectorAll("button")].every((button) =>
      Object.keys(button).some((key) => key.startsWith("__reactProps$")),
    ),
  );
}

/** Playwright's `test`, whose page.goto() also waits for hydration. */
export const test = base.extend({
  page: async ({ page }, runTest) => {
    const goto = page.goto.bind(page);
    page.goto = async (...args) => {
      const response = await goto(...args);
      await waitForHydration(page);
      return response;
    };
    await runTest(page);
  },
});
