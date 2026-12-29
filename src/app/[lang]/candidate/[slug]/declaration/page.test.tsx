import { afterEach, expect, it, vi } from "vitest";
import { PlaceError } from "@/components/sections/places";
import DeclarationPage from "./page";

/** A slug reaches the page only when the middleware could not read the API in time (#61). */
const open = (lang: string, slug: string, answer: () => Promise<Response>) => {
  vi.stubGlobal("fetch", answer);
  return DeclarationPage({ params: Promise.resolve({ lang, slug }) });
};
const notFound = async () => Response.json({ data: null, error: { code: "not_found" } }, { status: 404 });
afterEach(() => vi.unstubAllGlobals());

it("says the data could not be loaded, with a link to try the same address again, when the API is down or limits us", async () => {
  const down = async () => Promise.reject(new TypeError("fetch failed"));
  const limited = async () => Response.json({ data: null, error: { code: "rate_limited" } }, { status: 429 });
  for (const answer of [down, limited]) {
    const page = await open("ml", "hibi-eden", answer);
    expect(page.type).toBe(PlaceError);
    expect(page.props.retryHref).toBe("/ml/candidate/hibi-eden/declaration");
  }
});

it("sends a slug to the ID address once the API answers, and an unknown one to not found", async () => {
  const person = async () => Response.json({ data: { id: "pap-person:1", offices: [] } });
  await expect(open("ml", "one-match", person)).rejects.toMatchObject({ digest: expect.stringContaining("/ml/candidate/pap-person:1/declaration") });
  await expect(open("en", "nobody", notFound)).rejects.toMatchObject({ digest: expect.stringContaining("404") });
});
