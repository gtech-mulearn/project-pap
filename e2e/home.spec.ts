import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

/** True while a letter is moving (mid-bounce). */
const moved = (el: Element) => getComputedStyle(el).transform !== "none";

const TITLE = { en: "Who runs your street?", ml: "നിങ്ങളുടെ നാട് ആരുടെ കയ്യിൽ?" } as const;

const pages = [
  { path: "/", lang: "en", other: "/ml", otherLang: "ml" },
  { path: "/ml", lang: "ml", other: "/", otherLang: "en" },
] as const;

for (const { path, lang, other, otherLang } of pages) {
  test.describe(`home ${path}`, () => {
    test("renders with one h1 and the right language", async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1, name: TITLE[lang] })).toBeVisible();
    });

    test("shows the title in one language only (no subline)", async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText(TITLE[otherLang])).toHaveCount(0);
    });

    test("hides the title letters from screen readers", async ({ page }) => {
      await page.goto(path);
      const letters = page.locator("h1 [data-letter]");
      expect(await letters.count()).toBeGreaterThan(5);
      await expect(page.locator("h1 > [aria-hidden=true]").first()).toBeAttached();
      await expect(page.locator("h1 [data-letter]:not([aria-hidden=true] *)")).toHaveCount(0);
    });

    test("puts the skip link first", async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveAttribute("href", "#main");
    });

    test("switches language on the same page", async ({ page }) => {
      await page.goto(path);
      await page.locator(`nav a[hreflang="${otherLang}"]`).click();
      await expect(page).toHaveURL(other);
      await expect(page.locator("html")).toHaveAttribute("lang", otherLang);
    });

    test("has no serious accessibility issues", async ({ page }) => {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
      const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  });
}

test("while the public map is off, tapping Ernakulam opens its card, and Explore links to the district", async ({ page }) => {
  await page.route("**/api/map/config", (route) => route.fulfill({ json: { enabled: false } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Ernakulam" }).click();
  const explore = page.getByRole("link", { name: "Explore Ernakulam ›" });
  await expect(explore).toHaveAttribute("href", "/district/ernakulam");
  await expect(page.getByText("PILOT · LIVE NOW")).toBeVisible();
});

test("a district outside the pilot says so", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Kollam" }).press("Enter");
  await expect(page.getByText("Kollam comes after the pilot")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open district ›" })).toHaveAttribute("href", "/district/kollam");
});

test("search goes to the results page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Search a name, ward or place" }).fill("Kalamassery");
  await page.getByRole("main").getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL("/search?q=Kalamassery");
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("keeps the placeholder still", async ({ page }) => {
    await page.goto("/");
    const input = page.getByRole("combobox");
    await expect(input).toHaveAttribute("placeholder", "Kochi Corporation");
    await page.waitForTimeout(500);
    await expect(input).toHaveAttribute("placeholder", "Kochi Corporation");
  });

  test("has no cursor trail and no letter bounce", async ({ page }) => {
    await page.goto("/");
    const first = page.locator("h1 [data-letter]").nth(0);
    await first.hover();
    await page.waitForTimeout(200);
    expect(await first.evaluate(moved)).toBe(false);
    await expect(page.locator("canvas")).toHaveCount(0);
  });
});

test("hovering a title letter bounces only that letter", async ({ page }) => {
  await page.goto("/");
  const first = page.locator("h1 [data-letter]").nth(0);
  const next = page.locator("h1 [data-letter]").nth(1);
  const before = await next.boundingBox();
  await first.hover();
  await expect.poll(() => first.evaluate((el) => getComputedStyle(el).animationName)).toBe("letter-bounce");
  await expect.poll(() => first.evaluate(moved)).toBe(true);
  expect(await next.evaluate(moved)).toBe(false);
  expect(await next.boundingBox()).toEqual(before);
  await page.mouse.move(0, 0);
  await expect.poll(() => first.evaluate(moved)).toBe(false);
});

test("the cursor trail canvas covers the page but never takes clicks", async ({ page }) => {
  await page.goto("/");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveCSS("pointer-events", "none");
  await expect(canvas).toHaveCSS("position", "fixed");
  await page.mouse.move(100, 100);
  await page.mouse.move(400, 300, { steps: 10 });
  await page.getByRole("button", { name: "Ernakulam" }).click();
  await expect(page.getByRole("link", { name: "Explore Ernakulam ›" })).toBeVisible();
});

test("the suggestions work from the keyboard, and their number is announced (#235)", async ({ page }) => {
  const rows = ["/mla/anwar-sadath", "/mp/hibi-eden"].map((href) => ({ href, title: `Aluva ${href}`, caption: "Test row" }));
  await page.route("**/api/search?*", (route) => route.fulfill({ json: rows }));
  await page.goto("/");
  const box = page.getByRole("combobox");
  await box.fill("Aluva");
  const options = page.getByRole("option");
  await expect(options).toHaveCount(2);
  await expect(box).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("status").filter({ hasText: "Suggestions: 2" })).toHaveCount(1);

  await box.press("Escape");
  await expect(options).toHaveCount(0);
  await expect(box).toHaveValue("Aluva");
  await expect(box).toHaveAttribute("aria-expanded", "false");

  await box.press("ArrowDown");
  await box.press("ArrowDown");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(box).toHaveAttribute("aria-activedescendant", (await options.nth(1).getAttribute("id"))!);
  expect((await new AxeBuilder({ page }).include("main form").analyze()).violations).toEqual([]);
  await box.press("Enter");
  await expect(page).toHaveURL(rows[1].href);
});

test("a report opens as a dialog: Escape closes it, focus goes back, the text stays (#235)", async ({ page }) => {
  // Not the pages loaded ahead of a click: the mock API has no records for them.
  await page.route("**/*", (route) => (route.request().headers()["next-router-prefetch"] ? route.abort() : route.fallback()));
  await page.goto("/mp/hibi-eden");
  const link = page.getByRole("button", { name: "Report an error" }).first();
  await link.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Report an error" });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await dialog.getByRole("textbox").first().fill("The year is wrong");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("textbox").first()).toHaveValue("The year is wrong");
});

for (const [prefix, menu, here, search] of [["", "Menu", "About", "Search"], ["/ml", "മെനു", "ഈ പ്ലാറ്റ്ഫോം", "തിരയൽ"]]) {
  test(`${prefix}/about: the menu has the main pages and search, on a desktop and a phone (#229)`, async ({ page }) => {
    await page.goto(`${prefix}/about`);
    const header = page.getByRole("banner");
    const links = page.getByRole("navigation", { name: menu, exact: true }).getByRole("link");
    const paths = [prefix || "/", `${prefix}/browse`, `${prefix}/results`, `${prefix}/changes`, `${prefix}/about`];
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(paths);
    await expect(links.and(page.locator("[aria-current=page]"))).toHaveText([here]);

    await page.setViewportSize({ width: 360, height: 780 });
    await expect(links).toHaveCount(0); // behind the button
    await header.getByRole("button", { name: menu }).focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog");
    await expect(panel.getByRole("link")).toHaveCount(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(header.getByRole("button", { name: menu })).toBeFocused();

    await page.keyboard.press("Enter");
    await panel.getByRole("searchbox").fill("Kalamassery");
    await panel.getByRole("button", { name: search }).click();
    await expect(page).toHaveURL(`${prefix}/search?q=Kalamassery`);
  });
}
