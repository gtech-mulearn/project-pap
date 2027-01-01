import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { test } from "./hydrated-test";
import { PAGES } from "./page-list";

// One page of each type, in both languages, on a phone (#129): it opens, has its heading, links its source, fits 390 px
// and passes the accessibility check. Home has the same checks in home.spec.ts and reflow.spec.ts.
test.describe.configure({ mode: "parallel" });
test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }); // a request made through one would not reach page.route()

for (const { path, heading, source, noData } of PAGES) {
  for (const lang of ["en", "ml"] as const) {
    const prefix = lang === "ml" ? "/ml" : "";

    test(`${prefix}${decodeURIComponent(path)} opens, fits a phone and is accessible (#129)`, async ({ page }) => {
      // Not the pages behind the links: the mock API has no records for most of them.
      await page.route(/[?&]_rsc=/, (route) => route.abort());
      const response = await page.goto(prefix + path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1, name: typeof heading === "string" ? heading : heading[lang] })).toBeVisible();

      // What a search engine reads: canonical and other-language links, in <head> (#50).
      const html = await (await page.request.get(prefix + path, { headers: { "user-agent": "Googlebot/2.1" } })).text();
      const head = html.slice(0, html.indexOf("</head>"));
      const link = (start: string) => head.split(`<link rel="${start}" href="`)[1]?.split('"')[0];
      const [english, malayalam] = [link('alternate" hrefLang="en'), link('alternate" hrefLang="ml')];
      expect(english).toMatch(/^https:/);
      expect(malayalam).toBe(english.replace(/^(https:\/\/[^/]+)/, "$1/ml"));
      expect(link("canonical")).toBe(lang === "ml" ? malayalam : english);
      // The card a shared link shows, and a description of this page, not the site's (#121).
      const meta = (name: string) => head.split(`${name}" content="`)[1]?.split('"')[0];
      expect(meta('property="og:title')).toBeTruthy();
      expect(meta('property="og:image')).toMatch(/^https:/);
      expect(meta('property="og:description')).toBe(meta('name="description'));
      expect(meta('name="description')).not.toMatch(/^Your ward member|^നിങ്ങളുടെ വാർഡ്/);
      // The date of the records: the mock API's as_of.
      await expect(page.getByRole("main").getByText(lang === "ml" ? /^28 ഡിസം 2026 വരെയുള്ള രേഖകൾ/ : /^Records as of 28 Dec 2026/)).toHaveCount(noData ? 0 : 1);

      if (source) {
        const links = page.getByRole("main").locator(source === "record" ? `a[href^="${prefix}/source/"]` : 'a[href^="https://"]');
        await expect(links.first()).toBeVisible();
      }

      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth, "page width").toBeLessThanOrEqual(clientWidth);

      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    });
  }
}
