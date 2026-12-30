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
  "/ward/alangad-2025-ward-1",
  "/mla/v-d-satheesan",
  "/mla/v-d-satheesan/projects",
  "/mla/v-d-satheesan/sources",
  "/mayor/minimol-v-k",
  "/about",
  "/data",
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

// #52: a party with no name to show has a long label. In a row of people it must never cover the person's name.
const NOT_ON_RECORD = { person: { en: "Test Representative One (synthetic)", ml: "പരീക്ഷണ പ്രതിനിധി ഒന്ന് (സാങ്കൽപ്പികം)" }, label: { en: "Party not on record", ml: "പാർട്ടി രേഖയിൽ ഇല്ല" } };
const NAME_NOT_ADDED = { person: { en: "Test Representative Two (synthetic)", ml: "പരീക്ഷണ പ്രതിനിധി രണ്ട് (സാങ്കൽപ്പികം)" }, label: { en: "Party name not added yet", ml: "പാർട്ടിയുടെ പേര് ഇതുവരെ ചേർത്തിട്ടില്ല" } };
const SHORT_NAME = { person: { en: "Hibi Eden", ml: "ഹൈബി ഈഡൻ" }, label: { en: "INC", ml: "INC" } };
const SHORT_NAME_MLA = { person: { en: "Mathew Kuzhalnadan", ml: "മാത്യു കുഴൽനാടൻ" }, label: { en: "INC", ml: "INC" } };

for (const [path, people] of [
  ["/party/inc", [NOT_ON_RECORD, NAME_NOT_ADDED, SHORT_NAME_MLA]],
  ["/ward/kalamassery-municipality-2025-ward-2", [NOT_ON_RECORD, NAME_NOT_ADDED, SHORT_NAME]],
  // The MP's row on an MLA's Political position tab.
  ["/mla/pap-person:01a2a130-c31c-76b9-b5e7-452e3906b82d/position", [NAME_NOT_ADDED]],
] as const) {
  for (const lang of ["en", "ml"] as const) {
    test(`${lang === "ml" ? "/ml" : ""}${path} keeps the party chip off the name on a phone (#52)`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 844 });
      // Not the pages behind the rows: the mock API has no records for most of these people.
      await page.route(/[?&]_rsc=/, (route) => route.abort());
      await page.goto(lang === "ml" ? `/ml${path}` : path);
      for (const { person, label } of people) {
        const chip = page.getByRole("main").getByRole("link").filter({ hasText: person[lang] }).getByText(label[lang], { exact: true });
        await expect(chip, person.en).toBeVisible();
        const { name, box } = await chip.evaluate((el, text) => {
          // The text's own box: a word wider than its column runs past the element's box.
          const nodes = document.createTreeWalker(el.closest("a")!, NodeFilter.SHOW_TEXT);
          while (nodes.nextNode()) if (nodes.currentNode.textContent === text) break;
          const range = document.createRange();
          range.selectNodeContents(nodes.currentNode);
          return { name: range.getBoundingClientRect().toJSON() as DOMRect, box: el.getBoundingClientRect().toJSON() as DOMRect };
        }, person[lang]);
        expect(name.width, `${person.en}: the name is drawn`).toBeGreaterThan(0);
        const apart = box.left >= name.right || box.right <= name.left || box.top >= name.bottom || box.bottom <= name.top;
        expect(apart, `${person.en}: chip ${JSON.stringify(box)}, name ${JSON.stringify(name)}`).toBe(true);
        // A short name stays beside the person's name.
        if (label.en === "INC") expect(box.left, `${person.en}: the chip is beside the name`).toBeGreaterThanOrEqual(name.right);
      }
    });
  }
}
