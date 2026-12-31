import { expect, type Page } from "@playwright/test";
import { test } from "./hydrated-test";

// Security headers (#109): a static page, a page from the API, a redirect, a 404, the staff console and an API route.
for (const path of ["/", "/ml/mp/hibi-eden", "/places/alangad", "/no-such-page", "/admin", "/api/health"]) {
  test(`${path} sends the security headers`, async ({ request }) => {
    const headers = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["strict-transport-security"]).toBe("max-age=86400");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=(self)");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
}

/** Opens a page and returns the list that fills with what the content policy blocks there. */
async function openWatched(page: Page, path: string) {
  const blocked: string[] = [];
  await page.exposeFunction("policyViolation", (what: string) => blocked.push(what));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { policyViolation: (what: string) => void }).policyViolation(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
  // Not the pages behind the links: the mock API has no records for most of them.
  await page.route(/[?&]_rsc=/, (route) => route.abort());
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  return blocked;
}

for (const path of ["/", "/mp/hibi-eden", "/ml/mp/hibi-eden", "/place/alangad", "/search?q=seena", "/no-such-page", "/admin"]) {
  test(`${path} loads nothing the content policy blocks`, async ({ page }) => {
    expect(await openWatched(page, path)).toEqual([]);
  });
}

test("the check above notices what the content policy blocks", async ({ page }) => {
  const blocked = await openWatched(page, "/");
  await page.evaluate(() => fetch("https://blocked.example/").catch(() => {}));
  await expect.poll(() => blocked).toContain("connect-src https://blocked.example/");
});

test("photos load from the media server and from no other site", async ({ page }) => {
  const policy = (await page.request.get("/")).headers()["content-security-policy"];
  const media = policy.match(/img-src 'self' (https?:\/\/[^\s;]+);/)?.[1];
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  // Both sites would answer with a picture: only the policy can stop one.
  await page.route(/\/policy-test\.png$/, (route) => route.fulfill({ contentType: "image/png", body: png }));
  const blocked = await openWatched(page, "/");
  const loads = (src: string) =>
    page.evaluate(
      (url) =>
        new Promise<boolean>((resolve) => {
          const image = new Image();
          image.onload = () => resolve(true);
          image.onerror = () => resolve(false);
          image.src = url;
        }),
      src,
    );
  expect(await loads(`${media}/policy-test.png`)).toBe(true);
  expect(blocked).toEqual([]);
  expect(await loads("https://blocked.example/policy-test.png")).toBe(false);
  await expect.poll(() => blocked).toContain("img-src https://blocked.example/policy-test.png");
});

test("a stored staff file keeps the API's sandbox policy", async ({ request }) => {
  const headers = (await request.get("/api/staff/documents/0f194320d272/file")).headers();
  expect(headers["content-security-policy"]).toBe("sandbox");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});
