import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

/** "Use my location" on Home, with the shapes of e2e/mock-api: a point in ward 6 of Chendamangalam. */
const IN_WARD_6 = { latitude: 10.172, longitude: 76.23, accuracy: 20 };
const WARD_6 = "/ward/chendamangalam-grama-panchayat-2025-ward-6";

test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()
// The mock API has no such ward page or searches: only where the box leads is tested here.
test.beforeEach(async ({ page }) => {
  await page.route(/\/ward\/|\/search\?q=/, (route) => route.fulfill({ contentType: "text/html", body: "<title>Opened</title>" }));
  await page.route("**/api/search?*", (route) => route.fulfill({ json: [] }));
});

test("fills the box with the reader's ward, lists its places, and makes room for the suggestions", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(IN_WARD_6);
  await page.goto("/");
  await page.getByRole("button", { name: "Use my location" }).click();
  const found = page.getByRole("region", { name: "Your location is in" });
  await expect(found.getByRole("listitem")).toHaveText([/^Keralam/, /^Ernakulam/, /^Ernakulam/, /^Paravur/, /^Chendamangalam/, /^Ward 6/]);
  await expect(found.getByRole("link", { name: /^Ward 6/ })).toHaveAttribute("href", WARD_6);
  await expect(found).not.toContainText("rough location");
  const box = page.getByRole("searchbox");
  await expect(box).toHaveValue(/^Ward 6 · .+, Chendamangalam Grama Panchayat$/);
  await expect(box).toBeFocused();
  await box.fill("k");
  await expect(found).toHaveCount(0);
});

test("says what happens to the location while the browser asks for it", async ({ page }) => {
  await page.addInitScript(() => { navigator.geolocation.getCurrentPosition = () => {}; }); // not answered yet
  await page.goto("/");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByText("Your exact location stays on your device.")).toBeVisible();
});

test("Enter opens the found ward, and searches once the text is edited", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(IN_WARD_6);
  await page.goto("/");
  const box = page.getByRole("searchbox");
  await box.fill("old text"); // replaced by the place
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(box).toHaveValue(/^Ward 6 /);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(WARD_6);

  await page.goto("/");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(box).toHaveValue(/^Ward 6 /);
  await box.fill("Kochi");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/search\?q=Kochi$/);
});

test("says so in Malayalam when the location is rough", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ ...IN_WARD_6, accuracy: 5000 });
  await page.goto("/ml");
  await page.getByRole("button", { name: "എന്റെ സ്ഥാനം ഉപയോഗിക്കുക" }).click();
  await expect(page.getByText(/5 കിലോമീറ്റർ/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^വാർഡ് 6/ })).toHaveAttribute("href", `/ml${WARD_6}`);
});

test("says so outside the covered area, and when the reader refuses", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 8.5241, longitude: 76.9366, accuracy: 20 });
  await page.goto("/");
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByText("outside the area covered so far")).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await context.clearPermissions(); // a headless browser refuses at once what it was not granted
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "blocked for this site" })).toBeVisible();
});
