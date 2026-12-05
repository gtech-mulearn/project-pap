import { describe, expect, it } from "vitest";
import { mapLocalized } from "./i18n";

describe("mapLocalized", () => {
  it("builds { en, ml } by calling the function once per language", () => {
    const role = { en: "MLA", ml: "എം.എൽ.എ" };
    expect(mapLocalized((lang) => `${role[lang]} 2021–2026`)).toEqual({ en: "MLA 2021–2026", ml: "എം.എൽ.എ 2021–2026" });
  });

  it("passes exactly en then ml", () => {
    const seen: string[] = [];
    mapLocalized((lang) => (seen.push(lang), lang));
    expect(seen).toEqual(["en", "ml"]);
  });
});
