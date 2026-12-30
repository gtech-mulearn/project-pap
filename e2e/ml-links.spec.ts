import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

// A Malayalam reader stays in Malayalam (#140, #65): one page of each type the mock API has data for.
const PAGES = [
  "/ml",
  "/ml/about",
  "/ml/data",
  "/ml/messages",
  "/ml/search?q=seena",
  "/ml/browse",
  "/ml/browse?category=parties",
  "/ml/browse?category=topics",
  "/ml/browse?category=departments",
  "/ml/browse?category=money",
  "/ml/district/ernakulam",
  "/ml/district/kollam",
  "/ml/place/ernakulam-lok-sabha",
  "/ml/place/paravur",
  "/ml/place/alangad",
  "/ml/ward/alangad-2025-ward-1",
  "/ml/party/inc",
  "/ml/promise/pap-promise%3Asynthetic-1",
  "/ml/mla/v-d-satheesan",
  "/ml/mla/v-d-satheesan/projects",
  "/ml/mla/v-d-satheesan/sources",
  "/ml/mp/hibi-eden",
  "/ml/mp/hibi-eden/manifesto",
  "/ml/member/seena",
  "/ml/source/2caa67bcfed6",
];

/** Every link on the page to this site, less the language switch and links within the page. */
const LINKS = 'a[href^="/"]:not([hreflang])';

// Next loads the pages behind the links on screen ahead of a click. Only those the mock API has: the links to others
// are checked by address, never followed.
test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const unknown = request.headers()["next-router-prefetch"] && !PAGES.some((path) => path.split("?")[0] === pathname);
    return unknown ? route.abort() : route.fallback();
  });
});

for (const path of PAGES) {
  test(`${path} links only to Malayalam pages`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "ml");
    await expect(page.locator("main")).toBeVisible();
    const hrefs = await page.locator(LINKS).evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs.filter((href) => !/^\/ml(?=[/?#]|$)/.test(href))).toEqual([]);
  });
}

test("following links from the Malayalam home page never lands on an English one", async ({ page }) => {
  test.setTimeout(180_000);
  const known = new Set(PAGES);
  const visited = new Set<string>();
  const queue = ["/ml/district/ernakulam", "/ml/search?q=seena"];
  for (let from = queue.shift(); from; from = queue.shift()) {
    if (visited.has(from)) continue;
    visited.add(from);
    await page.goto(from);
    await expect(page.locator("main")).toBeVisible();
    const hrefs = await page.locator(LINKS).evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    for (const href of new Set(hrefs)) {
      if (!known.delete(href)) continue; // each page is reached once, by a real click
      await page.goto(from);
      await page.locator(`a[href="${href}"]:not([hreflang]):visible`).first().click();
      await expect(page).toHaveURL(href);
      await expect(page.locator("html")).toHaveAttribute("lang", "ml");
      queue.push(href);
    }
  }
  // The walk really went through the site, not only the first page.
  expect(visited.size).toBeGreaterThan(8);
});
