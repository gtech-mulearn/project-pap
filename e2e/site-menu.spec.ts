import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

for (const [prefix, menu, here, search] of [["", "Menu", "About", "Search"], ["/ml", "മെനു", "ഈ പ്ലാറ്റ്ഫോം", "തിരയൽ"]]) {
  test(`${prefix}/about: the menu has the main pages and search, on a desktop and a phone (#229)`, async ({ page }) => {
    await page.goto(`${prefix}/about`);
    const header = page.getByRole("banner");
    const links = page.getByRole("navigation", { name: menu, exact: true }).getByRole("link");
    const paths = [prefix || "/", `${prefix}/browse`, `${prefix}/results`, `${prefix}/changes`, `${prefix}/about`];
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(paths);
    await expect(links.and(page.locator("[aria-current=page]"))).toHaveText([here]);

    // The site name never runs under the control after it: overlapping text makes no sideways scroll.
    await page.evaluate(() => document.fonts.ready);
    for (const width of [360, 375, 416, 447, 448, 900]) {
      await page.setViewportSize({ width, height: 780 });
      const gap = await header.evaluate((el) => {
        const name = document.createRange();
        name.selectNodeContents(el.querySelector("a")!);
        const next = [...el.querySelectorAll("li a, button")].find((control) => control.getClientRects().length)!;
        return next.getBoundingClientRect().left - Math.max(...[...name.getClientRects()].map((line) => line.right));
      });
      expect(gap, `space after the site name at ${width}px`).toBeGreaterThan(0);
    }

    await page.setViewportSize({ width: 360, height: 780 });
    await expect(links).toHaveCount(0); // behind the button
    await header.getByRole("button", { name: menu }).focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog", { name: menu });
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
