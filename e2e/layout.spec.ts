import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PAGES } from "./page-list";

// What #234 and #237 ask of every public page: targets a finger can hit, text that can be read, one left edge.
test.describe.configure({ mode: "parallel" });
test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()
// Not the pages behind the links: the mock API has no records for most of them.
test.beforeEach(({ page }) => page.route(/[?&]_rsc=/, (route) => route.abort()));

const PATHS = ["/", ...PAGES.map(({ path }) => path), "/ward/kalamassery-municipality-2025-ward-2"]; // a councillor is /member/… in PAGES
const inLang = (lang: string, path: string) => (lang === "en" ? path : path === "/" ? "/ml" : `/ml${path}`);

/** Opens a page and waits until it has replaced the loading screen. */
async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("contentinfo").last()).toBeVisible();
}

/** Every text a reader sees, with what #234 and #237 say about it. */
const texts = (page: Page) =>
  page.evaluate(() => {
    const found = { small: [] as string[], codes: [] as string[], unmarked: [] as string[] };
    const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const text = nodes.currentNode.textContent!.trim();
      const el = nodes.currentNode.parentElement!;
      if (!text || el.closest("script, style, noscript, .sr-only, .glance-art-box")) continue; // the lettering inside the glance drawings is art
      if (/[\u0D00-\u0D7F]/.test(text) && el.closest<HTMLElement>("[lang]")?.lang !== "ml") found.unmarked.push(text);
      if (!el.checkVisibility()) continue;
      if (parseFloat(getComputedStyle(el).fontSize) < 12) found.small.push(text);
      if (/[a-z]_[a-z]/.test(text) && !el.closest("code, [translate=no]")) found.codes.push(text);
    }
    return found;
  });

for (const path of PATHS) {
  for (const lang of ["en", "ml"]) {
    const url = inLang(lang, path);
    test(`${decodeURIComponent(url)} has large enough targets and text (#234)`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await open(page, url);
      expect(await texts(page)).toEqual({ small: [], codes: [], unmarked: [] });
      const { violations } = await new AxeBuilder({ page }).withRules(["target-size"]).analyze();
      expect(violations.flatMap((v) => v.nodes.map((n) => n.html))).toEqual([]);
    });
  }
}

for (const path of ["/", "/browse", "/search?q=seena", "/district/ernakulam", "/district/kollam", "/place/paravur", "/place/alangad", "/ward/alangad-2025-ward-1", "/mla/v-d-satheesan", "/party/inc"]) {
  test(`${path}: header, content and footer share one left edge (#237)`, async ({ page }) => {
    for (const width of [768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, path);
      const edges = await page.evaluate(() => {
        const left = (el: Element | null | undefined) => Math.round(el!.getBoundingClientRect().left);
        // A person's name stands beside their photo, so their page is measured at its first heading.
        const content = document.querySelector("#in-charge") ?? document.querySelector("h1");
        return [document.querySelector("header a"), content, [...document.querySelectorAll("footer")].at(-1)?.querySelector("p")].map(left);
      });
      expect(new Set(edges).size, `${width} px: ${edges}`).toBe(1);
    }
  });
}

for (const url of ["/ml/mla/v-d-satheesan/manifesto", "/ml/mp/hibi-eden/manifesto", "/ml/ward/kalamassery-municipality-2025-ward-2"]) {
  test(`${url} does not scroll sideways with a wider font (#237)`, async ({ page }) => {
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await open(page, url);
      await page.addStyleTag({ content: "* { letter-spacing: 0.06em !important }" });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `${width} px`).toBeLessThanOrEqual(0);
    }
  });
}
