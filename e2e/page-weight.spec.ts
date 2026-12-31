import { expect, type Page } from "@playwright/test";
import { test } from "./hydrated-test"; // a page that broke in the browser is light, and does not move
import { PAGES } from "./page-list";

// Limits for cheap phones and mobile data (#239).
test.describe.configure({ mode: "parallel" });
test.use({ serviceWorkers: "block" });

/** Compressed JavaScript a text page may load, with what it loads ahead for its links. To see what grew: `npm run build` lists each page. */
const MAX_JS_KB = 170;
/** Google's limit for a "good" layout shift. */
const MAX_SHIFT = 0.1;

const inBoth = (path: string) => [path, path === "/" ? "/ml" : `/ml${path}`];

for (const path of ["/about", "/data"].flatMap(inBoth)) {
  test(`${path} loads less than ${MAX_JS_KB} KB of JavaScript`, async ({ page }) => {
    const sizes: Promise<number>[] = [];
    page.on("requestfinished", (request) => {
      if (/\.js(\?|$)/.test(request.url())) sizes.push(request.sizes().then((size) => size.responseBodySize));
    });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1")).toBeVisible();
    const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0) / 1024;
    expect(total).toBeGreaterThan(50); // the sizes were read
    expect(total).toBeLessThan(MAX_JS_KB);
  });
}

/** How far a page's content moves while it loads, when its fonts and the reader's own data come late. */
async function shiftOf(page: Page, path: string) {
  await page.route(/\.woff2$|\/api\/reader\//, async (route) => {
    await new Promise((later) => setTimeout(later, 600));
    await route.continue();
  });
  // Not the pages behind the links: the mock API has no records for most of them.
  await page.route(/[?&]_rsc=/, (route) => route.abort());
  await page.addInitScript(() => {
    const seen = { shift: 0 };
    Object.assign(window, { seen });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entry.hadRecentInput) seen.shift += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(path);
  await expect(page.locator("h1")).toBeVisible();
  await page.waitForTimeout(1000); // the late answers, and their drawing
  return page.evaluate(() => (window as unknown as { seen: { shift: number } }).seen.shift);
}

for (const path of ["/", ...PAGES.map((page) => page.path)].flatMap(inBoth)) {
  for (const [device, viewport] of Object.entries({ phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } })) {
    test.describe(device, () => {
      test.use({ viewport });
      test(`${path} does not jump while it loads`, async ({ page }) => {
        expect(await shiftOf(page, path)).toBeLessThan(MAX_SHIFT);
      });
    });
  }
}

for (const path of inBoth("/member/seena")) {
  test(`${path}, a short page, keeps the footer below the screen, where the loading screen put it`, async ({ page }) => {
    // A slow API shows the loading screen first. The test above sees that jump only when the mock API happens to be slow.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible(); // the page has replaced the loading screen
    expect((await page.getByRole("contentinfo").boundingBox())!.y).toBeGreaterThanOrEqual(844);
  });
}

test.describe("parts that load late (#239)", () => {
  test('a page stays when "Report an error" cannot be downloaded', async ({ page }) => {
    let late = false;
    await page.route(/\/_next\/static\/chunks\//, (route) => (late ? route.abort() : route.continue()));
    await page.goto("/about");
    late = true;
    await page.locator("footer").last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await expect(page.getByRole("heading", { level: 1, name: "About this platform" })).toBeVisible();
  });

  test("the language switch loads the other language's texts, and back", async ({ page }) => {
    await page.goto("/about");
    await page.locator('nav a[hreflang="ml"]').click();
    await expect(page).toHaveURL("/ml/about");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ഈ പ്ലാറ്റ്ഫോമിനെക്കുറിച്ച്");
    await expect(page.locator("nav[aria-label] a[hreflang]")).toHaveText(["English", "മലയാളം"]);
    await page.locator('nav a[hreflang="en"]').click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("About this platform");
  });

  test("a toast shows once each time", async ({ page }) => {
    await page.goto("/ward/alangad-2025-ward-1");
    const save = page.getByRole("button", { name: /my area/i });
    await save.click();
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(1);
    await save.click();
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(2);
  });
});
