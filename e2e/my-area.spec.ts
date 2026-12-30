import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

test("My area: saved on a ward page, kept on Home after a reload, in both languages, then removed", async ({ page }) => {
  await page.goto("/ward/alangad-ward-1");
  await page.getByRole("button", { name: "Save as my area" }).click();
  await expect(page.getByRole("button", { name: "Remove from my area" })).toBeVisible();

  await page.goto("/ml");
  await expect(page.getByRole("link", { name: /എന്റെ പ്രദേശം/ })).toHaveAttribute("href", /^\/ml\/ward\//);
  await page.goto("/");
  await page.reload();
  await page.getByRole("link", { name: /My area/ }).click();
  await expect(page).toHaveURL(/\/ward\/alangad-/);

  await page.goto("/");
  await page.getByRole("button", { name: "Remove from my area" }).click();
  await expect(page.getByRole("link", { name: /My area/ })).toHaveCount(0);
});
