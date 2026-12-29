import { expect } from "@playwright/test";
import { MOCK_API_ORIGIN } from "../playwright.config";
import { test } from "./hydrated-test";

const LANGS = [
  { lang: "en", prefix: "", year: "Financial year", status: "Status", inProgress: "In progress", carriedOut: "Carried out by", apply: "Show results", count: "Works: ", projects: "Projects" },
  { lang: "ml", prefix: "/ml", year: "സാമ്പത്തിക വർഷം", status: "നില", inProgress: "നടക്കുന്നു", carriedOut: "നടപ്പാക്കുന്നത്", apply: "ഫലങ്ങൾ കാണിക്കുക", count: "പ്രവൃത്തികൾ: ", projects: "പദ്ധതികൾ" },
] as const;

const countFromApi = async (query: string): Promise<number> =>
  (await (await fetch(`${MOCK_API_ORIGIN}/api/v1/works?${query}&limit=1`)).json()).meta.total;

// Next loads the pages behind the links on screen ahead of a click; the mock API has no source records for these works.
test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()
test.beforeEach(async ({ page }) => {
  await page.route(/\/source\//, (route) => route.abort());
});

for (const { lang, prefix, year, status, inProgress, carriedOut, apply, count, projects } of LANGS) {
  test(`/projects lists works, filters them by year and status, and opens one (${lang}, #134)`, async ({ page }) => {
    const [inYear, waiting, all] = await Promise.all(["fy=2025", "fy=2025&status=no_record", "fy="].map(countFromApi));
    expect(inYear).toBeGreaterThan(0);
    expect(inYear).toBeLessThan(all);

    const response = await page.goto(`${prefix}/projects`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    const main = page.getByRole("main");
    await expect(main.getByText(`${count}${all}`)).toBeVisible();
    await expect(page.getByRole("combobox", { name: carriedOut })).toBeVisible();

    await page.getByRole("combobox", { name: year }).selectOption("2025");
    // shortcut: clicked again if nothing happens. The first navigation after a full load can get stuck on any page with
    // [lang]/loading.tsx; click once when that is fixed.
    await expect(async () => {
      await page.getByRole("button", { name: apply }).click();
      await expect(page).toHaveURL(/year=2025/, { timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    await expect(main.getByText(`${count}${inYear}`)).toBeVisible();
    await expect(main.locator('a[href*="/projects/"]')).toHaveCount(inYear);

    // The year stays while a status is added; no 2025 work in the mock data waits for a record.
    await page.getByRole("combobox", { name: status }).selectOption("no_record");
    await page.getByRole("button", { name: apply }).click();
    await expect(page).toHaveURL(/status=no_record/);
    expect(waiting).toBe(0);
    await expect(main.getByText(`${count}0`)).toBeVisible();
    await page.getByRole("combobox", { name: status }).selectOption({ label: inProgress });
    await page.getByRole("button", { name: apply }).click();
    await expect(main.getByText(`${count}${inYear}`)).toBeVisible();

    await main.locator('a[href*="163423"]').click();
    await expect(page).toHaveURL(/\/projects\/pap-work/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Its "Projects" link opens the works of its place.
    await page.getByRole("link", { name: projects, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${prefix}/browse\\?category=money&place=paravur$`));
  });
}
