import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()

for (const [prefix, footer, more, corrected, person] of [
  ["", "Work on the facts", "Show more", "Corrected", "Hibi Eden"],
  ["/ml", "വിവരങ്ങളിൽ ചെയ്ത ജോലികൾ", "കൂടുതൽ കാണിക്കുക", "തിരുത്തിയത്", "ഹൈബി ഈഡൻ"],
]) {
  test(`${prefix}/contributors: from the footer, more rows, then one action in the address (#139)`, async ({ page }) => {
    // Not the pages loaded ahead of a click: the mock API has no records for most of them.
    await page.route("**/*", (route) => (route.request().headers()["next-router-prefetch"] ? route.abort() : route.fallback()));
    await page.goto(`${prefix}/about`);
    await page.getByRole("contentinfo").last().getByRole("link", { name: footer }).click();
    await expect(page).toHaveURL(`${prefix}/contributors`);
    const rows = page.locator('section[aria-labelledby="contributions-list"] li');
    await expect(rows).toHaveCount(3);
    // A term in office has no page of its own: no link.
    await expect(rows.first().getByRole("link")).toHaveCount(0);

    await page.getByRole("button", { name: more }).click();
    await expect(rows).toHaveCount(4);
    await expect(rows.last().getByRole("link")).toHaveAttribute("href", new RegExp(`^${prefix}/promise/`));
    await expect(page.getByRole("button", { name: more })).toHaveCount(0);

    await page.getByRole("main").getByRole("combobox").selectOption("corrected");
    await page.getByRole("main").locator("form button").click();
    await expect(page).toHaveURL(`${prefix}/contributors?action=corrected`);
    await expect(page.getByRole("heading", { level: 2, name: `${corrected}: 1`, exact: true })).toBeVisible();
    await expect(rows).toHaveCount(1);
    await rows.getByRole("link", { name: person }).click();
    await expect(page.getByRole("heading", { level: 1, name: person })).toBeVisible();
  });
}
