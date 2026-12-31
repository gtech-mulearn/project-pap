import { expect, type Page } from "@playwright/test";
import { test } from "./hydrated-test";

/** Pinching the home page map (#113). The shapes are those of e2e/mock-api. */
const areas = (page: Page) => page.locator("path.leaflet-interactive");
const label = (page: Page, text: string | RegExp) => page.locator(".leaflet-tooltip", { hasText: text });

async function middle(page: Page, of: ReturnType<Page["locator"]>) {
  await of.scrollIntoViewIfNeeded();
  const box = (await of.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
/** The drawing takes a pinch only once the page has read that the map is on. */
const mapIsOn = (page: Page) => page.locator("svg.touch-pan-x").waitFor();
async function ernakulam(page: Page) {
  await mapIsOn(page);
  return middle(page, page.locator('[data-district="ernakulam"]'));
}

// The lift has its own test (home-map.spec.ts); here nothing moves by itself.
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** A trackpad pinch as Chrome, Edge and Firefox tell it: wheel events with Ctrl. `amount` over 0 zooms in. */
async function trackpad(page: Page, at: { x: number; y: number }, amount: number) {
  await page.mouse.move(at.x, at.y);
  await page.keyboard.down("Control");
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -amount / 10);
  await page.keyboard.up("Control");
  await page.waitForTimeout(300); // over: no more events for 200 ms
}

/** The same as Safari on a Mac tells it. */
async function safari(page: Page, at: { x: number; y: number }, scale: number) {
  await page.evaluate(
    ({ x, y, scale }) => {
      const target = document.elementFromPoint(x, y)!;
      for (const [type, value] of [["gesturestart", 1], ["gesturechange", scale], ["gestureend", scale]] as const) {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
        target.dispatchEvent(Object.assign(event, { scale: value }));
      }
    },
    { ...at, scale },
  );
}

/** Two fingers, `from` and then `to` px apart. */
async function fingers(page: Page, { x, y }: { x: number; y: number }, from: number, to: number) {
  const client = await page.context().newCDPSession(page);
  const points = (apart: number) => [{ x: x - apart / 2, y, id: 0 }, { x: x + apart / 2, y, id: 1 }];
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(from) });
  for (let i = 1; i <= 8; i++) {
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(from + ((to - from) * i) / 8) });
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

/** One finger, 150 px up. */
async function swipeUp(page: Page, { x, y }: { x: number; y: number }) {
  const client = await page.context().newCDPSession(page);
  await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let i = 1; i <= 10; i++) await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 15 }] });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test("a trackpad pinch goes down one level at a time, and back up", async ({ page }) => {
  await page.goto("/");
  // Far more than one level needs, on purpose.
  await trackpad(page, await ernakulam(page), 300);
  await expect(areas(page)).toHaveCount(7);
  await trackpad(page, await middle(page, label(page, "Paravur")), 300);
  await expect(areas(page)).toHaveCount(8);
  await expect(page.locator("[data-map-card]")).toHaveCSS("opacity", "0"); // nothing was tapped
  await trackpad(page, await middle(page, label(page, "Chendamangalam")), 300);
  await expect(areas(page)).toHaveCount(19);

  // Wards are enlarged, not opened; the way back is first to their fitted size, then up.
  // Measured between two labels: Leaflet cuts an enlarged shape off at the map's edge.
  const spread = async () => (await label(page, /^9$/).boundingBox())!.x - (await label(page, /^6$/).boundingBox())!.x;
  const fitted = await spread();
  await trackpad(page, await middle(page, label(page, /^6$/)), 100);
  expect(await spread() / fitted).toBeCloseTo(Math.E, 1); // the size those wheel events stand for
  await expect(page.getByRole("heading", { name: "Chendamangalam" })).toBeVisible();
  const map = await middle(page, page.locator(".leaflet-container"));
  await trackpad(page, map, -400);
  expect(await spread()).toBeCloseTo(fitted, 0);
  await trackpad(page, map, -300);
  await expect(areas(page)).toHaveCount(8);
  await trackpad(page, map, -300);
  await expect(areas(page)).toHaveCount(7);
  await trackpad(page, map, -300);
  await expect(page.getByText("Tap a district on the map")).toBeVisible();
});

test("tap a place, then a pinch anywhere looks inside it", async ({ page }) => {
  await page.goto("/");
  await mapIsOn(page);
  await page.locator('[data-district="ernakulam"]').click();
  await trackpad(page, await middle(page, page.locator('[data-district="kannur"]')), 100);
  await expect(areas(page)).toHaveCount(7);
  const paravur = await middle(page, label(page, "Paravur"));
  await page.mouse.click(paravur.x, paravur.y);
  await trackpad(page, await middle(page, label(page, "Thripunithura")), 100);
  await expect(page.getByRole("heading", { name: "Paravur" })).toBeVisible();
  await expect(areas(page)).toHaveCount(8);
});

test("one long pinch opens one level, and never zooms the page, while the shapes are still being read", async ({ page }) => {
  await page.route("**/api/map/shapes?*", async (route) => {
    await new Promise((done) => setTimeout(done, 600));
    await route.continue();
  });
  await page.goto("/");
  const { x, y } = await ernakulam(page);
  await page.evaluate(() => {
    const left = ((window as unknown as { left: number[] }).left = []) as number[];
    window.addEventListener("wheel", (event) => event.defaultPrevented || left.push(event.deltaY));
  });
  await page.mouse.move(x, y);
  await page.keyboard.down("Control");
  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel(0, -20);
    await page.waitForTimeout(50);
  }
  await page.keyboard.up("Control");
  await page.waitForTimeout(300);
  await expect(areas(page)).toHaveCount(7);
  await expect(page.getByRole("heading", { name: "Ernakulam", exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { left: number[] }).left)).toEqual([]); // the browser would zoom the page with these
});

test("a small pinch springs back", async ({ page }) => {
  await page.goto("/");
  await trackpad(page, await ernakulam(page), 300);
  const first = areas(page).first();
  await first.waitFor();
  const before = (await first.boundingBox())!.width;
  await trackpad(page, await middle(page, label(page, "Paravur")), 20);
  await expect(areas(page)).toHaveCount(7);
  expect((await first.boundingBox())!.width).toBeCloseTo(before, 0);
});

test("works with Safari's own pinch events", async ({ page }) => {
  await page.goto("/");
  await safari(page, await ernakulam(page), 1.6);
  await expect(areas(page)).toHaveCount(7);
  await expect(page.locator("[data-map-card]")).toHaveCSS("opacity", "0"); // nothing was tapped
  await label(page, "Paravur").waitFor();
  await safari(page, await middle(page, label(page, "Paravur")), 1.6);
  await expect(areas(page)).toHaveCount(8);
  await safari(page, await middle(page, page.locator(".leaflet-container")), 0.6);
  await expect(areas(page)).toHaveCount(7);
});

test("an ordinary wheel over the map scrolls the page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.goto("/");
  await trackpad(page, await ernakulam(page), 300);
  await expect(areas(page)).toHaveCount(7);
  await page.evaluate(() => window.scrollTo(0, 0));
  const { x, y } = await middle(page, label(page, "Vypeen"));
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  await expect(areas(page)).toHaveCount(7);
});

test("while the public map is off, a pinch on the drawing is left to the browser", async ({ page }) => {
  await page.route("**/api/map/config", (route) => route.fulfill({ json: { enabled: false } }));
  await page.goto("/");
  await page.locator('[data-district="ernakulam"]').scrollIntoViewIfNeeded();
  const taken = await page.locator('[data-district="ernakulam"]').evaluate((district) => {
    const event = new WheelEvent("wheel", { deltaY: -50, ctrlKey: true, bubbles: true, cancelable: true });
    return !district.dispatchEvent(event);
  });
  expect(taken).toBe(false);
});

for (const viewport of [{ width: 390, height: 844 }, { width: 820, height: 900 }]) {
  test.describe(`touch screen, ${viewport.width} px wide`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });

    test("two fingers go down and up; one finger scrolls the page", async ({ page }) => {
      await page.goto("/");
      await fingers(page, await ernakulam(page), 40, 160);
      await expect(areas(page)).toHaveCount(7);
      await label(page, "Paravur").waitFor();
      await fingers(page, await middle(page, label(page, "Paravur")), 40, 160);
      await expect(areas(page)).toHaveCount(8);
      const map = page.locator(".leaflet-container");
      await fingers(page, await middle(page, map), 200, 60);
      await expect(areas(page)).toHaveCount(7);
      expect(await page.evaluate(() => window.visualViewport!.scale)).toBe(1); // the page itself was not zoomed

      // Over the title first: that a swipe scrolls at all.
      for (const over of [page.getByRole("heading", { level: 1 }), map]) {
        await page.evaluate(() => window.scrollTo(0, 0));
        const at = await middle(page, over);
        const before = await page.evaluate(() => window.scrollY);
        await swipeUp(page, at);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 50);
      }
    });
  });
}
