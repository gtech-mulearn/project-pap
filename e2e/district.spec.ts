import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { test, waitForHydration } from "./hydrated-test";

const PATH = "/district/ernakulam";

test.describe("district page (desktop)", () => {
  test("Explore on the Home map opens the district page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ernakulam" }).click();
    await page.getByRole("link", { name: "Explore Ernakulam ›" }).click();
    await expect(page).toHaveURL(PATH);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: "Ernakulam" })).toBeVisible();
    // The pilot is the Lok Sabha constituency, not the district (#39).
    await expect(page.getByRole("navigation", { name: "Where you are" })).toContainText("Lok Sabha constituency · pilot area");
    await expect(page).toHaveTitle(/^Ernakulam Lok Sabha constituency \(pilot area\)/);
  });

  test("renders in both languages", async ({ page }) => {
    for (const [path, lang] of [[PATH, "en"], [`/ml${PATH}`, "ml"]] as const) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
    }
  });

  test("a district without records shows its not-live-yet page (04c)", async ({ page }) => {
    const response = await page.goto("/district/kollam");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Kollam" })).toBeVisible();
    await expect(page.getByText("Kollam comes after the pilot")).toBeVisible();
  });

  test("an unknown district is not found", async ({ page }) => {
    const response = await page.goto("/district/atlantis");
    expect(response?.status()).toBe(404);
  });

  test("lists the places and links each to its page", async ({ page }) => {
    await page.goto(PATH);
    await expect(page.getByRole("link", { name: /Kalamassery.*6 local bodies/ })).toHaveAttribute("href", "/place/kalamassery");
    await expect(page.getByRole("link", { name: /Ernakulam.*7 assembly constituencies/ })).toHaveAttribute(
      "href",
      "/place/ernakulam-lok-sabha",
    );
    await expect(page.getByRole("link", { name: /Kochi Corporation/ })).toHaveAttribute("href", "/place/kochi-corporation");
  });

  test("the terms menu changes the chosen term (04a)", async ({ page }) => {
    await page.goto(PATH);
    const pill = page.getByRole("button", { name: /Terms for Ernakulam/ });
    await expect(pill).toContainText("16th Assembly · 18th Lok Sabha · Councils 2025 to 2030");
    await pill.click();
    await expect(page.getByText("Applies to every page you open from here.")).toBeVisible();
    await page.getByRole("radio", { name: "15th Assembly · 2021 to 2026" }).click();
    await expect(page.getByRole("radio", { name: "15th Assembly · 2021 to 2026" })).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await expect(pill).toContainText("15th Assembly · 18th Lok Sabha");
  });

  test("tapping a glance card turns only its sign over (04b), and back", async ({ page }) => {
    await page.goto(PATH);
    const card = page.getByRole("button", { name: /representatives/ });
    const flipper = card.locator("[data-slot=flip-card-inner]");
    await expect(card).toHaveAttribute("aria-pressed", "false");
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(flipper).toHaveClass(/rotate-y-180/);
    await expect(card.locator("[data-slot=glance-card]")).not.toHaveClass(/rotate-y-180/);
    await expect(card.locator("[data-slot=glance-card]")).toHaveClass(/bg-accent/);
    await expect(card.locator("[data-face=back] text", { hasText: /^1 MP$/ })).toHaveCount(1);
    await expect(card.locator("[data-face=front] text", { hasText: /^8$/ })).toHaveCount(1);
    await expect(page.getByRole("button", { name: /MLA and MP works/ })).toHaveAttribute("aria-pressed", "false");
    await card.press("Enter");
    await expect(card).toHaveAttribute("aria-pressed", "false");
    await expect(flipper).not.toHaveClass(/rotate-y-180/);
  });

  test("hovering a card lifts and tilts it outward, and swings the man's raised arm", async ({ page }) => {
    await page.goto(PATH);
    const people = page.getByRole("button", { name: /representatives/ });
    const works = page.getByRole("button", { name: /MLA and MP works/ });
    const arm = people.locator("g.group-hover\\:animate-art-arm-swing-hover");
    await expect(arm).toHaveCount(1);
    await people.hover();
    await expect.poll(() => people.evaluate((el) => getComputedStyle(el).rotate)).toBe("-2deg");
    await expect.poll(() => people.evaluate((el) => getComputedStyle(el).translate)).toBe("0px -4px");
    await expect.poll(() => arm.evaluate((el) => getComputedStyle(el).animationName)).toBe("art-arm-swing");
    await works.hover();
    await expect.poll(() => works.evaluate((el) => getComputedStyle(el).rotate)).toBe("2deg");
  });

  test("every tap replays the card's bounce", async ({ page }) => {
    await page.goto(PATH);
    const card = page.getByRole("button", { name: /MLA and MP works/ });
    const face = card.locator("[data-slot=glance-card]");
    await card.click();
    await expect(face).toHaveClass(/animate-card-bounce/);
    await page.waitForTimeout(300);
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "false");
    const time = await face.evaluate(
      (el) => el.getAnimations().find((a) => (a as CSSAnimation).animationName === "card-bounce")?.currentTime,
    );
    expect(Number(time)).toBeLessThan(250);
  });

  test("a money card spills coins that clear away", async ({ page }) => {
    await page.goto(PATH);
    const card = page.getByRole("button", { name: /MLA and MP fund allocation/ });
    await card.click();
    const coins = card.locator("[data-slot=coin-burst] img");
    await expect.poll(() => coins.count()).toBeGreaterThan(0);
    await expect(card.locator("[data-slot=coin-burst]")).toHaveCSS("pointer-events", "none");
    await expect.poll(() => coins.count(), { timeout: 3000 }).toBe(0);
  });

  test("tapping the picture brings in the catch", async ({ page }) => {
    await page.goto(PATH);
    await page.getByRole("button", { name: "Bring in the catch" }).click();
    await expect(page.locator(".animate-art-net-haul")).toHaveCount(3);
    const fish = page.locator(".animate-art-fish-jump");
    await expect(fish).toHaveCount(3);
    await expect(fish.first()).toHaveCSS("opacity", "0");
    // A fish is fully visible for about 0.7s; the default polling slows to once a second and can miss it.
    await expect
      .poll(() => fish.first().evaluate((el) => getComputedStyle(el).opacity), { intervals: [100], timeout: 3000 })
      .toBe("1");
    await expect(fish).toHaveCount(0, { timeout: 5000 });
  });

  test("the district picker lists all 14 districts", async ({ page }) => {
    await page.goto(PATH);
    await page.getByRole("combobox", { name: "District" }).click();
    await expect(page.getByRole("option")).toHaveCount(14);
  });

  test("has no serious accessibility issues", async ({ page }) => {
    await page.goto(PATH);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  });

  test("with reduced motion, the art stands still", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(PATH);
    await waitForHydration(page);
    const names = await page.locator(".animate-art-net").first().evaluate((el) => getComputedStyle(el).animationName);
    expect(names).toBe("none");
    const card = page.getByRole("button", { name: /MLA and MP fund allocation/ });
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(200);
    await expect(card.locator("[data-slot=coin-burst] img")).toHaveCount(0);
    await context.close();
  });
});

test.describe("district page (phone)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("puts the glance panel before the places, and the seats scroll sideways", async ({ page }) => {
    await page.goto(PATH);
    const glance = await page.getByRole("region", { name: "Ernakulam at a glance" }).boundingBox();
    const lokSabha = await page.getByRole("region", { name: "Lok Sabha constituency" }).boundingBox();
    expect(glance!.y).toBeLessThan(lokSabha!.y);

    const viewport = page.locator("[data-slot=scroll-area-viewport]");
    const { scrollWidth, clientWidth } = await viewport.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(scrollWidth).toBeGreaterThan(clientWidth);
  });

  test("the terms menu fits the screen", async ({ page }) => {
    await page.goto(PATH);
    await page.getByRole("button", { name: /Terms for Ernakulam/ }).click();
    const menu = await page.locator("[data-slot=popover-content]").boundingBox();
    expect(menu!.x).toBeGreaterThanOrEqual(0);
    expect(menu!.x + menu!.width).toBeLessThanOrEqual(390);
  });
});
