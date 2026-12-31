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

test("My area: opening Home does not send the saved area to the server", async ({ page }) => {
  const paths: string[] = [];
  page.on("request", (request) => paths.push(new URL(request.url()).pathname));
  await page.addInitScript(() =>
    localStorage.setItem("pap.my-area", JSON.stringify({ path: "/ward/alangad-ward-1", name: { en: "Ward 1", ml: "വാർഡ് 1" } })),
  );

  await page.goto("/");
  await expect(page.getByRole("link", { name: /My area/ })).toBeInViewport();
  // Next has prefetched the links on screen once it asks for the district card's, so My area's would be among them.
  await page.getByRole("button", { name: "Ernakulam", exact: true }).click();
  await page.getByRole("link", { name: "Explore Ernakulam ›" }).scrollIntoViewIfNeeded();
  await expect.poll(() => paths).toContain("/district/ernakulam");
  await page.getByRole("link", { name: /My area/ }).hover();
  await page.waitForLoadState("networkidle");
  expect(paths.filter((path) => path.includes("/ward/"))).toEqual([]);
});
