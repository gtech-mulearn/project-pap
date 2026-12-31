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

/** The card keeps its room when it is not seen. */
const card = (page: Page) => page.locator("[data-map-card]");
const seen = (page: Page, yes: boolean) => expect(card(page)).toHaveCSS("opacity", yes ? "1" : "0");
/** Back on the drawing, with no district chosen. */
const onDrawing = (page: Page) => expect(page.getByText("Tap a district on the map")).toBeVisible();

/** Opens a place from the card's list, which is there for the keyboard and screen readers. */
const enter = (page: Page, name: string | RegExp) => page.getByRole("listitem").getByRole("button", { name }).press("Enter");

for (const width of [390, 768, 1440]) {
  test(`goes from Ernakulam to a ward's page and back, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await lookInside(page);
    await expect(page.getByRole("link", { name: "Explore Ernakulam ›" })).toHaveAttribute("href", "/district/ernakulam");
    await expect(areas(page)).toHaveCount(7);

    await enter(page, "Paravur");
    await expect(page.getByRole("heading", { name: "Paravur" })).toBeFocused();
    await expect(areas(page)).toHaveCount(8);
    await enter(page, "Chendamangalam");
    await expect(areas(page)).toHaveCount(19);
    // The labels of the level before must not hide a big ward's number.
    await expect(page.locator(".leaflet-tooltip", { hasText: /^3$/ })).toBeVisible();
    await enter(page, /^Ward 5 ·/);
    await expect(page.getByRole("link", { name: /^Explore Ward 5 · .+ ›$/ })).toHaveAttribute("href", "/ward/chendamangalam-grama-panchayat-2025-ward-5");
    await expect(page.locator("path[data-selected]")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    await page.getByRole("button", { name: "Paravur" }).press("Enter");
    await expect(areas(page)).toHaveCount(8);
    await page.getByRole("button", { name: "Keralam", exact: true }).press("Enter");
    await onDrawing(page);
    await expect(page.getByRole("button", { name: "Ernakulam", exact: true })).toBeFocused();
  });
}

for (const width of [390, 1440]) {
  test(`writes every local body's name on the map, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await lookInside(page);
    await enter(page, "Paravur");
    const names = page.locator(".leaflet-tooltip").filter({ visible: true });
    await expect.poll(async () => (await names.allTextContents()).sort()).toEqual([
      "Chendamangalam", "Chittattukara", "Ezhikkara", "Kottuvally", "North Paravur", "Puthenvelikkara", "Vadakkekara", "Varappuzha",
    ]);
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
  // The card is about the chosen place, and its path leads back to Ernakulam.
  const explore = page.getByRole("link", { name: "Explore Paravur ›" });
  await expect(explore).toHaveAttribute("href", "/place/paravur");
  await page.getByRole("navigation", { name: "Where you are on the map" }).getByRole("button", { name: "Ernakulam" }).press("Enter");
  await seen(page, false);
  await expect(page.locator("path[data-selected]")).toHaveCount(0);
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
    await enter(page, "Paravur");
    await expect(areas(page)).toHaveCount(8);
    await expect(page.locator(".leaflet-behind-pane path")).toHaveCount(7);
    await expect(page.locator(".leaflet-behind-pane path.opacity-25")).toHaveCount(6);
    await expect(page.locator(".leaflet-container[data-moving]")).toHaveCount(0);
    await page.getByRole("button", { name: "Ernakulam", exact: true }).press("Enter");
    await expect(areas(page)).toHaveCount(7);
    await expect(page.locator(".leaflet-behind-pane path")).toHaveCount(0);
    await page.getByRole("button", { name: "Keralam", exact: true }).press("Enter");
    await onDrawing(page);
    expect(await title.boundingBox()).toEqual(before);
  });
});

test("the card shows only for a tapped place, and a tap outside takes it away", async ({ page }) => {
  await page.goto("/");
  const title = page.getByRole("heading", { level: 1 });
  await page.locator('[data-district="kollam"]').click();
  await expect(page.getByRole("link", { name: "Open district ›" })).toBeVisible();
  await title.click();
  await onDrawing(page);

  const tap = async (text: string | RegExp, times = 1) => {
    const { x, y, width, height } = (await page.locator(".leaflet-tooltip", { hasText: text }).boundingBox())!;
    await page.mouse.click(x + width / 2, y + height / 2, { clickCount: times });
  };
  await page.locator('[data-district="ernakulam"]').dblclick();
  await expect(areas(page)).toHaveCount(7);
  await seen(page, false);
  const before = await page.locator(".leaflet-container").boundingBox();
  await tap("Paravur");
  await seen(page, true);
  expect(await page.locator(".leaflet-container").boundingBox()).toEqual(before); // the map stays in place
  await title.click();
  await seen(page, false);
  await expect(page.locator("path[data-selected]")).toHaveCount(0);

  await tap("Paravur", 2);
  await expect(areas(page)).toHaveCount(8);
  await seen(page, false);
  await tap("Chendamangalam", 2);
  await expect(areas(page)).toHaveCount(19);
  await seen(page, false);
  await tap(/^3$/);
  await seen(page, true);
  await expect(page.getByRole("link", { name: /^Explore Ward 3/ })).toBeVisible();
  await title.click();
  await seen(page, false);
  await expect(areas(page)).toHaveCount(19);
});

for (const [width, name] of [[1440, "Paravur"], [1440, "Thripunithura"], [390, "Paravur"]] as const) {
  test(`a tapped area gets an arrow from its Explore button, and nothing else: ${name}, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1200 });
    await page.goto("/");
    await lookInside(page);
    await expect(page.locator("[data-area-arrow]")).toHaveCount(0);
    const { x, y, width: w, height: h } = (await label(page, name).boundingBox())!;
    await page.mouse.click(x + w / 2, y + h / 2);
    await expect(page.getByRole("link", { name: `Explore ${name} ›` })).toBeVisible();
    const ends = () =>
      page.evaluate(() => {
        const line = document.querySelector<SVGPathElement>("[data-area-arrow] path")!;
        const area = document.querySelector<SVGPathElement>("path[data-selected]")!;
        if (!line.getAttribute("d")) return null;
        const on = (at: number) => line.getPointAtLength(at).matrixTransform(line.getScreenCTM()!);
        const [from, to] = [on(0), on(line.getTotalLength())];
        const button = document.querySelector("[data-explore]")!.getBoundingClientRect();
        const away = Math.max(button.left - from.x, from.x - button.right, button.top - from.y, from.y - button.bottom);
        return { away: Math.round(away), inArea: area.isPointInFill(to.matrixTransform(area.getScreenCTM()!.inverse())) };
      });
    await expect.poll(ends).toEqual({ away: 6, inArea: true });
    // Near the area: at its height beside the map, or right under it on a phone.
    const area = (await page.locator("path[data-selected]").boundingBox())!;
    const button = (await page.locator("[data-explore]").boundingBox())!;
    if (width === 1440) expect(button.y + button.height / 2).toBeCloseTo(area.y + area.height / 2, 0);
    else expect(Math.abs(button.y - (area.y + area.height) - 40)).toBeLessThan(2); // the box includes the white line
    // The path, the name and the notes are there, but not seen.
    for (const part of [page.getByRole("navigation", { name: "Where you are on the map" }), card(page).getByRole("heading"), card(page).locator("> div")]) {
      expect((await part.boundingBox())!.height).toBeLessThanOrEqual(1);
    }
    await page.getByRole("heading", { level: 1 }).click();
    await expect(page.locator("[data-area-arrow]")).toHaveCount(0);
  });
}

test("a double tap never brings up the whole card, however slowly the next level loads", async ({ page }) => {
  await page.goto("/");
  await lookInside(page);
  await expect(areas(page)).toHaveCount(7);
  await page.route("**/api/map/shapes?level=local_body*", async (route) => {
    await new Promise((done) => setTimeout(done, 2500));
    await route.continue();
  });
  const { x, y, width, height } = (await label(page, "Paravur").boundingBox())!;
  await page.mouse.dblclick(x + width / 2, y + height / 2);
  const parts = [page.getByRole("navigation", { name: "Where you are on the map" }), card(page).getByRole("heading"), card(page).getByRole("link", { name: "Explore Paravur ›" })];
  const loading = page.getByRole("status").filter({ hasText: "Loading…" });
  await expect(loading).toHaveCSS("opacity", "1"); // after a second
  for (const part of parts) expect((await part.boundingBox())!.width).toBeLessThanOrEqual(1);
  await expect(areas(page)).toHaveCount(8);
  await seen(page, false);
});

test("the list of places is seen only while the keyboard is in it", async ({ page }) => {
  await page.goto("/");
  await lookInside(page);
  const place = page.getByRole("listitem").getByRole("button", { name: "Kalamassery" });
  const height = async () => (await place.locator("xpath=ancestor::ul").boundingBox())!.height;
  await expect(place).toHaveCount(1);
  expect(await height()).toBeLessThanOrEqual(1);
  await page.getByRole("link", { name: "Explore Ernakulam ›" }).focus();
  await page.keyboard.press("Tab");
  await expect(place).toBeFocused();
  expect(await height()).toBeGreaterThan(100);
});

test("a place without a shape is listed as such", async ({ page }) => {
  await page.goto("/");
  await lookInside(page);
  await enter(page, "Thripunithura");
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

test("keeps the level above on the map when the next one cannot be read", async ({ page }) => {
  await page.route("**/api/map/shapes?level=local_body*", (route) => route.fulfill({ status: 502, json: {} }));
  await page.goto("/");
  await lookInside(page);
  await enter(page, "Paravur");
  await expect(page.getByText("The map could not be loaded.")).toBeVisible();
  await expect(areas(page)).toHaveCount(7);
  await page.unroute("**/api/map/shapes?level=local_body*");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(areas(page)).toHaveCount(8);
});

test("opening a ward marks it, and the map stays at its size", async ({ page }) => {
  await page.goto("/");
  await lookInside(page);
  await enter(page, "Paravur");
  await enter(page, "Chendamangalam");
  await expect(areas(page)).toHaveCount(19);
  const before = (await areas(page).first().boundingBox())!.width;
  await enter(page, /^Ward 5 ·/);
  await expect(page.locator("path[data-selected]")).toHaveCount(1);
  expect((await areas(page).first().boundingBox())!.width).toBeCloseTo(before, 0);
});

/** Changes the map's answers on their way to the page. */
async function change(page: Page, part: "config" | "shapes", edit: (data: any, url: URL) => void) { // eslint-disable-line @typescript-eslint/no-explicit-any
  await page.route(`**/api/map/${part}*`, async (route) => {
    const url = new URL(route.request().url());
    const asked = new URL(url);
    if (part === "shapes") asked.searchParams.set("v", "c26fcf0cd3ea74e4"); // the one version the mock API has
    const data = await (await route.fetch({ url: asked.href })).json();
    edit(data, url);
    await route.fulfill({ json: data });
  });
}

for (const answer of ["late", "failed"]) {
  test(`going back from a seat whose shapes are ${answer} shows all the seats again`, async ({ page }) => {
    await page.route("**/api/map/shapes?level=local_body*", async (route) => {
      if (answer === "failed") return route.fulfill({ status: 502, json: {} });
      await new Promise((done) => setTimeout(done, 3000));
      await route.continue().catch(() => {}); // the page no longer waits for it
    });
    await page.goto("/");
    await lookInside(page);
    const far = label(page, "Thripunithura");
    const before = (await far.boundingBox())!;
    await enter(page, "Paravur");
    if (answer === "failed") await expect(page.getByText("The map could not be loaded.")).toBeVisible();
    await expect.poll(async () => (await far.boundingBox())!.y).not.toBeCloseTo(before.y, 0);
    const back = page.getByRole("button", { name: "Ernakulam", exact: true });
    await (answer === "failed" ? back.click() : back.press("Enter")); // while loading, the way back is for the keyboard
    await expect.poll(async () => (await far.boundingBox())!.y).toBeCloseTo(before.y, 0);
    await expect(areas(page)).toHaveCount(7);
  });
}

for (const [path, note] of [
  ["/", "Chendamangalam Grama Panchayat lies in 2 assembly constituencies. Only the wards in Paravur are shown here."],
  ["/ml", "2 നിയമസഭാ മണ്ഡലങ്ങളിലായാണ്. പറവൂർ മണ്ഡലത്തിലെ വാർഡുകൾ മാത്രമാണ് ഇവിടെ കാണിക്കുന്നത്."],
]) {
  test(`a local body in two seats shows only the opened seat's wards, ${path}`, async ({ page }) => {
    await change(page, "shapes", (data) => {
      const other = { id: "ocd-division/country:in/state:kl/delimitation:2008/ac:77", name: { en: "Kalamassery" } };
      for (const { properties: ward } of data.features) {
        if (ward.type !== "ward") continue;
        if (ward.number === 1) ward.assembly_seats = [other];
        if (ward.number === 2) ward.assembly_seats.push(other);
      }
    });
    await page.goto(path);
    if (path === "/") await lookInside(page);
    else {
      await page.getByRole("button", { name: "എറണാകുളം", exact: true }).click();
      await page.getByRole("button", { name: "മാപ്പിൽ ഉള്ളിലേക്ക് നോക്കുക" }).click();
    }
    await enter(page, path === "/" ? "Paravur" : "പറവൂർ");
    await enter(page, path === "/" ? "Chendamangalam" : "ചേന്ദമംഗലം");
    await expect(areas(page)).toHaveCount(18);
    await expect(page.getByText(note)).toBeVisible();
    const ward = path === "/" ? "Ward" : "വാർഡ്";
    await expect(page.getByRole("button", { name: new RegExp(`^${ward} 2( ·|$)`) })).toBeVisible();
    await expect(page.getByRole("button", { name: new RegExp(`^${ward} 1( ·|$)`) })).toHaveCount(0);
  });
}

test("when the map changes while open, its shapes are read again in the new version", async ({ page }) => {
  let version = "c26fcf0cd3ea74e4";
  const read: string[] = [];
  await change(page, "config", (data) => (data.map_version = version));
  await change(page, "shapes", (data, { searchParams }) => {
    data.map_version = version;
    read.push(`${searchParams.get("level")} ${searchParams.get("v")}`);
  });
  await page.goto("/");
  await lookInside(page);
  await expect(areas(page)).toHaveCount(7);
  version = "abc123";
  await enter(page, "Paravur");
  await expect.poll(() => read).toContain("local_body abc123");
  await expect.poll(() => read).toContain("ac abc123"); // the level behind it
  await expect(areas(page)).toHaveCount(8);
});

test("closes when the map is switched off while open, without taking the focus from the reader", async ({ page }) => {
  await page.clock.install();
  let enabled = true;
  await page.route("**/api/map/config", async (route) => (enabled ? route.continue() : route.fulfill({ json: { enabled } })));
  await page.goto("/");
  await lookInside(page);
  await expect(areas(page)).toHaveCount(7);
  const search = page.getByRole("combobox").or(page.getByRole("searchbox")).first();
  await search.focus();
  enabled = false;
  await page.clock.fastForward("06:00");
  await expect(areas(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Explore Ernakulam ›" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Look inside on the map" })).toHaveCount(0);
  await expect(search).toBeFocused();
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
