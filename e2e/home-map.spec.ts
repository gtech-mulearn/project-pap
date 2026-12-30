import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { test } from "./hydrated-test";

/** The home page map (#113), with the shapes of e2e/mock-api: Paravur's local bodies and Chendamangalam's wards. */
const areas = (page: Page) => page.locator("path.leaflet-interactive");

for (const width of [390, 768, 1440]) {
  test(`goes from Ernakulam to a ward's page and back, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Ernakulam" }).click();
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
    await expect(page.getByRole("link", { name: "Open ward page ›" })).toHaveAttribute("href", "/ward/chendamangalam-grama-panchayat-ward-5");
    await expect(page.locator("path[data-selected]")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.getByRole("button", { name: "Paravur" }).click();
    await expect(areas(page)).toHaveCount(8);
    await page.getByRole("button", { name: "Keralam", exact: true }).click();
    await expect(page.getByText("Tap a district on the map")).toBeVisible();
  });
}

test("a tap on the map opens the area under it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ernakulam" }).click();
  await page.locator(".leaflet-tooltip", { hasText: "Paravur" }).waitFor();
  const label = (await page.locator(".leaflet-tooltip", { hasText: "Paravur" }).boundingBox())!;
  await page.mouse.click(label.x + label.width / 2, label.y + label.height / 2);
  await expect(page.getByRole("heading", { name: "Paravur" })).toBeVisible();
});

test("a place without a shape is listed as such", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ernakulam" }).click();
  await page.getByRole("button", { name: "Thripunithura" }).click();
  await expect(page.getByRole("button", { name: "Thripunithura Municipality Shape not added yet" })).toBeVisible();
});

test("says when the shapes cannot be read, and tries again", async ({ page }) => {
  await page.route("**/api/map/shapes?*", (route) => route.fulfill({ status: 502, json: {} }));
  await page.goto("/");
  await page.getByRole("button", { name: "Ernakulam" }).click();
  await expect(page.getByText("The map could not be loaded.")).toBeVisible();
  await page.unroute("**/api/map/shapes?*");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(areas(page)).toHaveCount(7);
});

for (const path of ["/", "/ml"]) {
  test(`the opened map has no serious accessibility issues, ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole("button", { name: path === "/" ? "Ernakulam" : "എറണാകുളം" }).click();
    await expect(areas(page)).toHaveCount(7);
    const { violations } = await new AxeBuilder({ page }).exclude("nextjs-portal").analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
}
