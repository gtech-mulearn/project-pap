import { expect, type Page } from "@playwright/test";
import { test } from "./hydrated-test";

// Security headers (#109): a static page, a page from the API, a redirect, a 404, the staff console and an API route.
for (const path of ["/", "/ml/mp/hibi-eden", "/places/alangad", "/no-such-page", "/admin", "/api/health"]) {
  test(`${path} sends the security headers`, async ({ request }) => {
    const headers = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(headers["content-security-policy-report-only"]).toContain("default-src 'self'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["strict-transport-security"]).toBe("max-age=31536000");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
}

/** Opens a page and returns the list that fills with what the content policy would block there. */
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
  test(`${path} loads nothing the content policy would block`, async ({ page }) => {
    expect(await openWatched(page, path)).toEqual([]);
  });
}

test("the check above notices what the content policy would block", async ({ page }) => {
  const blocked = await openWatched(page, "/");
  await page.evaluate(() => fetch("https://blocked.example/").catch(() => {}));
  await expect.poll(() => blocked).toContain("connect-src https://blocked.example/");
});
