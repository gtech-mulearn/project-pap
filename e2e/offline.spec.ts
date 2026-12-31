import { expect, type Page } from "@playwright/test";
import { test } from "./hydrated-test";

// Offline reading (#111): public/sw.js saves the pages a reader opens.
const TEXT = {
  en: { saved: /^No internet\. This is a copy saved on \d{1,2} \w+ \d{4}\.$/, offline: "You are offline" },
  ml: { saved: /^ഇന്റർനെറ്റ് ഇല്ല\. \d{1,2} \S+ \d{4}-ന് സേവ് ചെയ്ത പകർപ്പാണിത്\.$/, offline: "ഇന്റർനെറ്റ് ഇല്ല" },
} as const;

const savedPages = (page: Page) =>
  page.evaluate(async () => (await (await caches.open("pap-pages-v1")).keys()).map((r) => new URL(r.url).pathname));
const waitUntilSaved = (page: Page, path: string) => expect.poll(() => savedPages(page), { timeout: 15_000 }).toContain(path);
/** Next's scripts and styles are saved too: without them the saved page would have no design. */
const isStyled = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

for (const [lang, prefix] of [["en", ""], ["ml", "/ml"]] as const) {
  test(`a visited page opens offline with its date (${lang})`, async ({ page, context }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const path = `${prefix}/mp/hibi-eden`;
    await page.goto(path);
    const title = await page.getByRole("heading", { level: 1 }).innerText();
    const background = await isStyled(page);
    await expect(page.getByText(TEXT[lang].saved)).toHaveCount(0);
    await waitUntilSaved(page, path);

    await context.setOffline(true);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByText(TEXT[lang].saved)).toBeVisible();
    expect(await isStyled(page)).toBe(background);
    expect(errors).toEqual([]);

    // Back online, the page is the server's again.
    await context.setOffline(false);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByText(TEXT[lang].saved)).toHaveCount(0);
  });

  test(`a page never opened says so offline (${lang})`, async ({ page, context }) => {
    await page.goto(prefix || "/");
    await waitUntilSaved(page, prefix || "/");
    await context.setOffline(true);
    // Not page.goto(): this page is not React's, so there is nothing to hydrate.
    await page.evaluate((url) => location.assign(url), `${prefix}/mla/v-d-satheesan`);
    await expect(page.getByRole("heading", { level: 1, name: TEXT[lang].offline })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
  });
}

test("pictures further down a phone page show offline, without scrolling to them first", async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const failed: string[] = [];
  await page.goto("/ml/mla/v-d-satheesan");
  await waitUntilSaved(page, "/ml/mla/v-d-satheesan");
  // Fonts too, also one that arrives after the page is saved.
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return performance.getEntriesByType("resource").map((entry) => new URL(entry.name).pathname).filter((path) => path.endsWith(".woff2"));
  });
  expect(fonts.length).toBeGreaterThan(0);
  const pictures = await page.locator('img[src^="/art/"], img[src^="/assets/"]').evaluateAll((images) => images.map((image) => image.getAttribute("src")!));
  expect(pictures.length).toBeGreaterThan(0);
  const missing = () =>
    page.evaluate(async (all) => {
      const cache = await caches.open("pap-files-v1");
      const found = await Promise.all(all.map((src) => cache.match(src)));
      return all.filter((_, i) => !found[i]);
    }, [...pictures, ...fonts]);
  await expect.poll(missing, { timeout: 15_000 }).toEqual([]);

  await context.setOffline(true);
  page.on("requestfailed", (request) => failed.push(new URL(request.url()).pathname));
  await page.reload();
  await page.mouse.wheel(0, 20_000);
  await expect(page.getByRole("contentinfo")).toBeInViewport();
  // Not a font the page did not use online: where there is no Arial (Linux, Android), the browser tries one more, and
  // then shows the device's own.
  const used = (path: string) => !path.endsWith(".woff2") || fonts.includes(path);
  expect(failed.filter((path) => /^\/(art|assets|_next\/static)\//.test(path) && used(path))).toEqual([]);
});

test("a page opened by a link click is saved too", async ({ page, context }) => {
  await page.goto("/ml/district/ernakulam");
  await waitUntilSaved(page, "/ml/district/ernakulam");
  await page.locator('a[href="/ml/place/ernakulam-lok-sabha"]:visible').first().click();
  await expect(page).toHaveURL("/ml/place/ernakulam-lok-sabha");
  await waitUntilSaved(page, "/ml/place/ernakulam-lok-sabha");
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(TEXT.ml.saved)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("not-found pages, the staff console and the API are never saved", async ({ page }) => {
  await page.goto("/about");
  await waitUntilSaved(page, "/about");
  await page.goto("/mp/not-a-person");
  await page.evaluate(() => fetch("/api/reader/me"));
  await page.route("**/api/staff/**", (route) => route.fulfill({ status: 401, json: { has_error: true, data: null, error: { code: "unauthorized", message: "Sign in." } } }));
  await page.goto("/admin");
  await page.goto("/ml/about");
  await waitUntilSaved(page, "/ml/about");
  expect((await savedPages(page)).sort()).toEqual(["/about", "/ml/about"]);
  const files = await page.evaluate(async () => (await (await caches.open("pap-files-v1")).keys()).map((r) => new URL(r.url).pathname));
  expect(files.filter((path) => /^\/(api|admin)/.test(path))).toEqual([]);
});
