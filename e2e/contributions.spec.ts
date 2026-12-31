import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

test.use({ serviceWorkers: "block" }); // a request made through one would not reach page.route()

for (const [prefix, footer, next, corrected, person, lost] of [
  ["", "Work on the facts", "Next ›", "Corrected", "Hibi Eden", "This place in the list was not found."],
  ["/ml", "വിവരങ്ങളിൽ ചെയ്ത ജോലികൾ", "അടുത്തത് ›", "തിരുത്തിയത്", "ഹൈബി ഈഡൻ", "പട്ടികയിലെ ഈ സ്ഥാനം കണ്ടെത്തിയില്ല."],
]) {
  test(`${prefix}/contributors: from the footer, the next page and one action in the address (#139)`, async ({ page }) => {
    // Not the pages loaded ahead of a click: the mock API has no records for most of them.
    await page.route("**/*", (route) => (route.request().headers()["next-router-prefetch"] ? route.abort() : route.fallback()));
    await page.goto(`${prefix}/about`);
    await page.getByRole("contentinfo").last().getByRole("link", { name: footer }).click();
    await expect(page).toHaveURL(`${prefix}/contributors`);
    const rows = page.locator('section[aria-labelledby="contributions-list"] li');
    await expect(rows).toHaveCount(3);
    // A term in office has no page of its own: no link.
    await expect(rows.first().getByRole("link")).toHaveCount(0);

    await page.getByRole("link", { name: next }).click();
    const second = `${prefix}/contributors?after=synthetic-contribution-3`;
    await expect(page).toHaveURL(second);
    await expect(rows).toHaveCount(1);
    await expect(rows.getByRole("link")).toHaveAttribute("href", new RegExp(`^${prefix}/promise/`));
    await expect(page.getByRole("link", { name: next })).toHaveCount(0);

    // A record and back, and a refresh, keep the place.
    await rows.getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`${prefix}/promise/`));
    await page.goBack();
    await expect(page).toHaveURL(second);
    await page.reload();
    await expect(rows).toHaveCount(1);

    await page.getByRole("main").getByRole("combobox").selectOption("corrected");
    await page.getByRole("main").locator("form button").click();
    await expect(page).toHaveURL(`${prefix}/contributors?action=corrected`);
    await expect(page.getByRole("heading", { level: 2, name: `${corrected}: 1`, exact: true })).toBeVisible();
    await expect(rows).toHaveCount(1);
    await rows.getByRole("link", { name: person }).click();
    await expect(page.getByRole("heading", { level: 1, name: person })).toBeVisible();
  });

  test(`${prefix}/contributors: a place that is not in the list (#139)`, async ({ page }) => {
    await page.goto(`${prefix}/contributors?after=nonsense`);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(lost);
    await page.getByRole("main").locator(`a[href="${prefix}/contributors"]`).click();
    await expect(page).toHaveURL(`${prefix}/contributors`);
    await expect(page.locator('section[aria-labelledby="contributions-list"] li')).toHaveCount(3);
  });
}
