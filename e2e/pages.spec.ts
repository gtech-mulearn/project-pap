import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

// One page of each type, in both languages, on a phone (#129): it opens, has its heading, links its source, fits 390 px
// and passes the accessibility check. Home has the same checks in home.spec.ts and reflow.spec.ts.
type PageType = {
  path: string;
  /** The h1, or part of a long one. A string is the same in both languages (the record has no Malayalam). */
  heading: string | { en: string; ml: string };
  /** "record": links a /source/ page. "document": links the official document. Left out: the page shows no source today. */
  source?: "record" | "document";
  /** Serious axe rules the page is known to break (#56). Any other rule fails the test; delete these with the fix. */
  known?: ("aria-prohibited-attr" | "color-contrast")[];
  /** The page reads nothing from the API, so it has no as-of date. */
  noData?: true;
};

const LETTERS = "aria-prohibited-attr"; // the title split into letters
const CONTRAST = "color-contrast"; // grey notes on a tinted background

const FORMER_MP = "/candidate/pap-person:01a2a131-0614-7849-82c2-6f1ab0703d2d";
const PROMISE = encodeURIComponent("pap-promise:eci/in/2019-04/pc-general#pap-party:in/inc@en#1");
const PROJECT = encodeURIComponent("pap-work:kl/mplads/ws-mp352-2025-2026-163423");
const MLA = { en: "V. D. Satheesan", ml: "വി. ഡി. സതീശൻ" };
const MP = { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" };
const DECLARATION = { en: "Full declaration", ml: "പൂർണ്ണ സത്യവാങ്മൂലം" };

const PAGES: PageType[] = [
  { path: "/about", heading: { en: "About this platform", ml: "ഈ പ്ലാറ്റ്ഫോമിനെക്കുറിച്ച്" }, known: [LETTERS], noData: true },
  { path: "/data", heading: { en: "Open data", ml: "ഓപ്പൺ ഡാറ്റ" }, source: "document", known: [LETTERS], noData: true },
  { path: "/messages", heading: { en: "My messages", ml: "എന്റെ സന്ദേശങ്ങൾ" }, known: [LETTERS], noData: true },
  { path: "/search?q=seena", heading: { en: "Results for “seena”", ml: "ഫലങ്ങൾ “seena”" } },
  { path: "/browse", heading: { en: "Browse records", ml: "രേഖകൾ കാണുക" }, source: "record" },
  { path: "/district/ernakulam", heading: { en: "Ernakulam", ml: "എറണാകുളം" } },
  { path: "/district/kollam", heading: { en: "Kollam", ml: "കൊല്ലം" }, noData: true }, // not live yet
  { path: "/place/ernakulam-lok-sabha", heading: { en: "Ernakulam Lok Sabha", ml: "എറണാകുളം ലോക്സഭ" }, known: [LETTERS] },
  { path: "/place/paravur", heading: { en: "Paravur", ml: "പറവൂർ" } },
  { path: "/place/alangad", heading: { en: "Alangad Grama Panchayat", ml: "ആലങ്ങാട് ഗ്രാമപഞ്ചായത്ത്" }, known: [LETTERS] },
  { path: "/places/alangad/funds", heading: { en: "Funds and debt", ml: "ഫണ്ടും കടവും" }, known: [LETTERS] },
  { path: "/ward/alangad-ward-1", heading: { en: "Ward 1", ml: "വാർഡ് 1" }, known: [LETTERS] },
  { path: "/party/inc", heading: "Indian National Congress", known: [LETTERS] },
  { path: `/promise/${PROMISE}`, heading: "Minimum Income Guarantee", source: "record", known: [LETTERS] },
  { path: `/projects/${PROJECT}`, heading: { en: "Completion work of Govt.Boys HSS, North Paravur", ml: "വടക്കൻ പറവൂർ ഗവ. ബോയ്സ് ഹയർ സെക്കൻഡറി സ്കൂളിന്റെ പൂർത്തീകരണ പ്രവൃത്തി" }, source: "record", known: [LETTERS, CONTRAST] },
  { path: "/source/2caa67bcfed6", heading: { en: "Source record", ml: "ഉറവിട രേഖ" }, source: "document", known: [LETTERS, CONTRAST] },
  // People in office, and their tabs
  { path: "/mla/v-d-satheesan", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/position", heading: MLA, source: "record", known: [CONTRAST] },
  { path: "/mla/v-d-satheesan/manifesto", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/projects", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/funds", heading: MLA, source: "record" },
  { path: "/mla/v-d-satheesan/sources", heading: MLA, source: "record", known: [CONTRAST] },
  { path: "/mla/v-d-satheesan/questions", heading: MLA, source: "record" },
  { path: "/mp/hibi-eden", heading: MP },
  { path: "/mp/hibi-eden/manifesto", heading: MP },
  { path: "/mp/hibi-eden/projects", heading: MP },
  { path: "/mp/hibi-eden/funds", heading: MP, source: "record" },
  { path: "/mayor/minimol-v-k", heading: { en: "Test Mayor (synthetic)", ml: "പരീക്ഷണ മേയർ (സാങ്കൽപ്പികം)" }, known: [CONTRAST] },
  { path: "/member/pap-person:synthetic-seena", heading: { en: "Seena (synthetic)", ml: "സീന (സാങ്കൽപ്പികം)" }, known: [CONTRAST] },
  { path: "/member/seena", heading: { en: "Which person?", ml: "ഏത് വ്യക്തി?" } }, // a name two people share
  // People with no office now
  { path: FORMER_MP, heading: MP, source: "record", known: [LETTERS] },
  { path: `${FORMER_MP}/manifesto`, heading: { en: "Manifesto", ml: "പ്രകടനപത്രിക" }, known: [LETTERS] },
  { path: `${FORMER_MP}/manifesto/${PROMISE}`, heading: "Minimum Income Guarantee", source: "record", known: [LETTERS] },
  { path: `${FORMER_MP}/declaration`, heading: DECLARATION, known: [LETTERS] }, // none added yet
  { path: "/candidate/pap-person:01a2a130-c796-7779-824b-9957d788a733/declaration", heading: DECLARATION, source: "record", known: [LETTERS, CONTRAST] },
];

test.describe.configure({ mode: "parallel" });
test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }); // a request made through one would not reach page.route()

for (const { path, heading, source, known = [], noData } of PAGES) {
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
      expect(serious.filter((v) => !known.some((id) => id === v.id)).map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
    });
  }
}
