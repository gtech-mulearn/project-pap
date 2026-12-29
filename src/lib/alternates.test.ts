import { afterEach, expect, it, vi } from "vitest";
import { pageAlternates } from "./alternates";

afterEach(() => vi.unstubAllEnvs());

it("links a page to itself and to the same page in each language", () => {
  vi.stubEnv("PAP_SITE_URL", "https://pap.example");
  expect(pageAlternates("ml", "/mp/hibi-eden")).toEqual({
    canonical: "https://pap.example/ml/mp/hibi-eden",
    languages: { en: "https://pap.example/mp/hibi-eden", ml: "https://pap.example/ml/mp/hibi-eden", "x-default": "https://pap.example/mp/hibi-eden" },
  });
  expect(pageAlternates("en", "/")).toMatchObject({ canonical: "https://pap.example/", languages: { ml: "https://pap.example/ml" } });
});
