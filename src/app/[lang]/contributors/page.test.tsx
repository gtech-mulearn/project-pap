import { afterEach, expect, it, vi } from "vitest";
import { PlaceError } from "@/components/sections/places";
import ContributorsPage from "./page";

afterEach(() => vi.unstubAllGlobals());

it("says the list could not be loaded, with a link to try the same address again, when the API fails (#139)", async () => {
  for (const answer of [
    async () => Promise.reject(new TypeError("fetch failed")),
    async () => Response.json({ data: null, error: { code: "unavailable" } }, { status: 503 }),
  ]) {
    vi.stubGlobal("fetch", answer);
    const page = await ContributorsPage({ params: Promise.resolve({ lang: "ml" }), searchParams: Promise.resolve({ action: "corrected", after: "c-20" }) });
    expect(page.type).toBe(PlaceError);
    expect(page.props.retryHref).toBe("/ml/contributors?action=corrected&after=c-20");
  }
});
