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
  await page.getByRole("main").getByLabel("Search a name, ward or place").fill("Kalamassery");
  await page.getByRole("main").getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL("/search?q=Kalamassery");
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("keeps the placeholder still", async ({ page }) => {
    await page.goto("/");
    const input = page.getByRole("searchbox");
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
