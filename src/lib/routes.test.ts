import { describe, expect, it } from "vitest";
import { routes, withQuery } from "./routes";

describe("withQuery", () => {
  it("returns the path alone without a query", () => {
    expect(withQuery("/browse")).toBe("/browse");
    expect(withQuery("/browse", {})).toBe("/browse");
  });

  it("adds one param", () => {
    expect(withQuery("/browse", { election: "assembly-2021" })).toBe("/browse?election=assembly-2021");
  });

  it("appends to a query string the path already has", () => {
    expect(withQuery("/places/x/funds?year=2025-26", { election: "lok-sabha-2019" })).toBe(
      "/places/x/funds?year=2025-26&election=lok-sabha-2019",
    );
  });

  it("drops undefined (and empty) values", () => {
    expect(withQuery("/browse", { election: undefined })).toBe("/browse");
    expect(withQuery("/browse", { a: "1", b: undefined, c: "" })).toBe("/browse?a=1");
  });

  it("encodes values", () => {
    expect(withQuery("/search", { q: "v d satheesan & co" })).toBe("/search?q=v+d+satheesan+%26+co");
    expect(withQuery("/search", { q: "കളമശ്ശേരി" })).toBe(`/search?q=${encodeURIComponent("കളമശ്ശേരി")}`);
  });
});

describe("routes.place and routes.ward", () => {
  it("link straight to the real pages, not to the old addresses that redirect (#127)", () => {
    expect(routes.place("kalamassery")).toBe("/place/kalamassery");
    expect(routes.ward("kalamassery-municipality-ward-12")).toBe("/ward/kalamassery-municipality-ward-12");
    expect(routes.placeFunds("kochi-corporation")).toBe("/places/kochi-corporation/funds");
  });
});

describe("routes.office", () => {
  it("puts an MLA's and an MP's v6 pages under their office", () => {
    expect(routes.office("mla", "v-e-abdul-gafoor")).toBe("/mla/v-e-abdul-gafoor");
    expect(routes.office("mp", "hibi-eden", "/position")).toBe("/mp/hibi-eden/position");
  });
});
