import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()
test.beforeEach(async ({ page }) => {
  await page.route(/[?&]_rsc=/, (route) => route.abort()); // not the pages behind the links
});

const PROJECT = encodeURIComponent("pap-work:kl/mplads/ws-mp352-2025-2026-163423");
const DECLARATION = "/candidate/pap-person:01a2a130-c796-7779-824b-9957d788a733/declaration";

const TEXTS = {
  en: {
    prefix: "",
    title: "Case CC 127/2023 in the Kerala Assembly 2026 affidavit of V. D. Satheesan",
    caution: "A pending case is not a conviction.",
    leftOut: "Some entries on this page are not shown",
    report: "The portal reports completion. No completion certificate is on record yet.",
    headings: ["President, Alangad Grama Panchayat · Start date", "Vice president, Alangad Grama Panchayat · Start date", "Election · Polling date", "Fund · Year"],
  },
  ml: {
    prefix: "/ml",
    title: "വി. ഡി. സതീശൻ: Kerala Assembly 2026 സത്യവാങ്മൂലത്തിലെ കേസ് CC 127/2023",
    caution: "തീർപ്പാകാത്ത കേസ് ശിക്ഷയല്ല.",
    leftOut: "ഈ പേജിലെ ചില വിവരങ്ങൾ കാണിക്കുന്നില്ല",
    report: "പൂർത്തീകരണ സർട്ടിഫിക്കറ്റ് ഇതുവരെ രേഖയിലില്ല.",
    headings: ["പ്രസിഡന്റ്, ആലങ്ങാട് ഗ്രാമപഞ്ചായത്ത് · ആരംഭ തീയതി", "Vice president, ആലങ്ങാട് ഗ്രാമപഞ്ചായത്ത് · ആരംഭ തീയതി", "തിരഞ്ഞെടുപ്പ് · വോട്ടെടുപ്പ് തീയതി", "ഫണ്ട് · വർഷം"],
  },
};

for (const { prefix, title, caution, leftOut, report, headings } of Object.values(TEXTS)) {
  test(`${prefix}/changes shows no internal ID, and a case only with its person and the caution (#230)`, async ({ page }) => {
    for (const query of ["", `?id=${PROJECT}`, "?type=affidavit_case"]) {
      await page.goto(`${prefix}/changes${query}`);
      await expect(page.locator("#changes-list")).toBeVisible();
      expect(await page.getByRole("main").innerText()).not.toMatch(/pap-|ocd-/);
    }
    // The second case is not in the affidavit any more.
    const rows = page.locator('section[aria-labelledby="changes-list"] li');
    await expect(rows).toHaveCount(1);
    await expect(rows.getByRole("link", { name: title })).toHaveAttribute("href", prefix + DECLARATION);
    await expect(rows).toContainText(caution);
    await expect(page.getByRole("main")).toContainText(leftOut);
    await expect(page.getByRole("main")).not.toContainText("Synthetic old value");
  });

  test(`${prefix}/changes names the office of a term, and the kind of a record without a page (#230)`, async ({ page }) => {
    await page.goto(`${prefix}/changes?type=office_term`);
    await expect(page.getByRole("main").getByRole("heading", { level: 3 })).toHaveText(headings);
    expect(await page.getByRole("main").innerText()).not.toMatch(/pap-|ocd-/);
  });

  test(`${prefix}/projects: a completion report without a certificate is explained (#255)`, async ({ page }) => {
    await page.goto(`${prefix}/projects/${PROJECT}`);
    await expect(page.getByRole("main").getByText(report)).toBeVisible();
  });
}

test("a manifesto on record in English only says so on the Malayalam page, not on the English one (#249)", async ({ page }) => {
  const note = "ഇവിടെ കാണിക്കുന്ന വാഗ്ദാനങ്ങൾ ഇംഗ്ലീഷിൽ മാത്രമാണ് രേഖയിലുള്ളത്.";
  await page.goto("/ml/mp/hibi-eden/manifesto");
  await expect(page.getByText(note)).toBeVisible();
  await expect(page.locator('section[aria-labelledby="promises"] li [lang="en"]').first()).toBeVisible();
  await page.goto("/mp/hibi-eden/manifesto");
  await expect(page.locator('section[aria-labelledby="promises"] li').first()).toBeVisible();
  await expect(page.getByText("The promises shown here are on record only in Malayalam.")).toHaveCount(0);
  await expect(page.locator('section[aria-labelledby="promises"] li [lang]')).toHaveCount(0);
});
