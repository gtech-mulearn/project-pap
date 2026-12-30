import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { test } from "./hydrated-test";

/** The home page map (#113), with the shapes of e2e/mock-api: Paravur's local bodies and Chendamangalam's wards. */
const areas = (page: Page) => page.locator("path.leaflet-interactive");
const label = (page: Page, text: string) => page.locator(".leaflet-tooltip", { hasText: text });

// The lift has its own test below; here nothing moves.
test.use({ contextOptions: { reducedMotion: "reduce" } });

async function lookInside(page: Page) {
  await page.getByRole("button", { name: "Ernakulam", exact: true }).click();
  await page.getByRole("button", { name: "Look inside on the map" }).click();
}

for (const width of [390, 768, 1440]) {
  test(`goes from Ernakulam to a ward's page and back, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await lookInside(page);
    await expect(page.getByRole("link", { name: "Explore Ernakulam ›" })).toHaveAttribute("href", "/district/ernakulam");
    await expect(areas(page)).toHaveCount(7);

    await page.getByRole("button", { name: "Paravur" }).click();
    await expect(page.getByRole("heading", { name: "Paravur" })).toBeFocused();
    await expect(areas(page)).toHaveCount(8);
    await page.getByRole("button", { name: "Chendamangalam" }).click();
    await expect(areas(page)).toHaveCount(19);
    // The labels of the level before must not hide a big ward's number.
    await expect(page.locator(".leaflet-tooltip", { hasText: /^3$/ })).toBeVisible();
    await page.getByRole("button", { name: /^Ward 5 ·/ }).click();
    await expect(page.getByRole("link", { name: "Open ward page ›" })).toHaveAttribute("href", "/ward/chendamangalam-grama-panchayat-2025-ward-5");
    await expect(page.locator("path[data-selected]")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.getByRole("button", { name: "Paravur" }).click();
    await expect(areas(page)).toHaveCount(8);
    await page.getByRole("button", { name: "Keralam", exact: true }).click();
    await expect(page.getByRole("button", { name: "Look inside on the map" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ernakulam", exact: true })).toBeFocused();
  });
}

test("a tap chooses an area, and a double tap opens it", async ({ page }) => {
  await page.goto("/");
  const drawn = page.locator('[data-district="ernakulam"]');
  await drawn.click();
  await expect(page.getByRole("link", { name: "Explore Ernakulam ›" })).toBeVisible();
  await expect(areas(page)).toHaveCount(0);
  await page.waitForTimeout(500); // apart from the next two taps
  const selectedText = () => page.evaluate(() => getSelection()!.toString());
  await drawn.dblclick();
  await expect(areas(page)).toHaveCount(7);
  expect(await selectedText()).toBe("");

  const { x, y, width, height } = (await label(page, "Paravur").boundingBox())!;
  const at = [x + width / 2, y + height / 2] as const;
  await page.mouse.click(...at);
  await expect(page.locator("path[data-selected]")).toHaveCount(1);
  await expect(areas(page)).toHaveCount(7);
  await page.waitForTimeout(500);
  await page.mouse.dblclick(...at);
  await expect(page.getByRole("heading", { name: "Paravur" })).toBeVisible();
  await expect(areas(page)).toHaveCount(8);
  expect(await selectedText()).toBe("");
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the opened area lifts over its faded neighbours, and the page stays in place", async ({ page }) => {
    await page.goto("/");
    const title = page.getByRole("heading", { level: 1 });
    const before = await title.boundingBox();
    await lookInside(page);
    await expect(areas(page)).toHaveCount(7);
    await page.getByRole("button", { name: "Paravur" }).click();
    await expect(areas(page)).toHaveCount(8);
    await expect(page.locator(".leaflet-behind-pane path")).toHaveCount(7);
    await expect(page.locator(".leaflet-behind-pane path.opacity-25")).toHaveCount(6);
    await expect(page.locator(".leaflet-container[data-moving]")).toHaveCount(0);
    await page.getByRole("button", { name: "Ernakulam", exact: true }).click();
    await expect(areas(page)).toHaveCount(7);
    await expect(page.locator(".leaflet-behind-pane path")).toHaveCount(0);
    await page.getByRole("button", { name: "Keralam", exact: true }).click();
    await expect(page.getByRole("button", { name: "Look inside on the map" })).toBeVisible();
    expect(await title.boundingBox()).toEqual(before);
  });
});

test("a place without a shape is listed as such", async ({ page }) => {
  await page.goto("/");
  await lookInside(page);
  await page.getByRole("button", { name: "Thripunithura" }).click();
  await expect(page.getByRole("button", { name: "Thripunithura Municipality Shape not added yet" })).toBeVisible();
});

test("says when the shapes cannot be read, and tries again", async ({ page }) => {
  await page.route("**/api/map/shapes?*", (route) => route.fulfill({ status: 502, json: {} }));
  await page.goto("/");
  await lookInside(page);
  await expect(page.getByText("The map could not be loaded.")).toBeVisible();
  await page.unroute("**/api/map/shapes?*");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(areas(page)).toHaveCount(7);
});

for (const path of ["/", "/ml"]) {
  test(`the opened map has no serious accessibility issues, ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path === "/") await lookInside(page);
    else {
      await page.getByRole("button", { name: "എറണാകുളം", exact: true }).click();
      await page.getByRole("button", { name: "മാപ്പിൽ ഉള്ളിലേക്ക് നോക്കുക" }).click();
    }
    await expect(areas(page)).toHaveCount(7);
    const { violations } = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
}
