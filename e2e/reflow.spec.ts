import { expect, test } from "@playwright/test";

// One page of each type that scrolled sideways on a phone (#110): the term pill, long one-word names, the header's
// language toggle, the fund chips and the sources list. Thripunithura is the longest place name in the pilot.
const PATHS = [
  "/",
  "/district/ernakulam",
  "/place/alangad",
  "/place/paravur",
  "/place/ernakulam-lok-sabha",
  "/place/thripunithura",
  "/ward/alangad-ward-1",
  "/mla/v-d-satheesan",
  "/mla/v-d-satheesan/projects",
  "/mla/v-d-satheesan/sources",
  "/mayor/minimol-v-k",
  "/about",
  "/browse",
  "/browse?category=parties",
  "/browse?category=topics",
  "/browse?category=money",
];

for (const path of PATHS) {
  for (const prefix of ["", "/ml"]) {
    const url = prefix + path === "/ml/" ? "/ml" : prefix + path;

    test(`${url} fits a phone screen without scrolling sideways (#110)`, async ({ page }) => {
      for (const width of [360, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(url);
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth, `${url} at ${width} px`).toBeLessThanOrEqual(clientWidth);
        // The language toggle shows both languages in full: its pill used to shrink and clip the second one.
        const toggle = page.getByRole("navigation").filter({ has: page.locator("a[hreflang]") }).first();
        const fit = await toggle.evaluate((el) => ({ needed: el.scrollWidth, shown: el.clientWidth, right: el.getBoundingClientRect().right }));
        expect(fit.needed, `language toggle at ${width} px`).toBeLessThanOrEqual(fit.shown);
        expect(fit.right, `language toggle at ${width} px`).toBeLessThanOrEqual(width);
      }
    });
  }
}
