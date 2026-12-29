import { expect } from "@playwright/test";
import { test } from "./hydrated-test";

// Security headers (#109): a static page, a page from the API, a redirect, a 404, the staff console and an API route.
for (const path of ["/", "/ml/mp/hibi-eden", "/places/alangad", "/no-such-page", "/admin", "/api/health"]) {
  test(`${path} sends the security headers`, async ({ request }) => {
    const headers = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(headers["content-security-policy-report-only"]).toContain("default-src 'self'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["strict-transport-security"]).toBe("max-age=31536000");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
}

for (const path of ["/", "/mp/hibi-eden", "/place/alangad", "/search?q=seena"]) {
  test(`${path} loads nothing the content policy would block`, async ({ page }) => {
    const blocked: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) blocked.push(message.text());
    });
    // Not the pages behind the links: the mock API has no records for most of them.
    await page.route(/[?&]_rsc=/, (route) => route.abort());
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(blocked).toEqual([]);
  });
}
