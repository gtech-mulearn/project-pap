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

describe("routes with ?election=", () => {
  it("browse and place carry the election, nothing for Now", () => {
    expect(routes.browse()).toBe("/browse");
    expect(routes.browse({ election: "lok-sabha-2024" })).toBe("/browse?election=lok-sabha-2024");
    expect(routes.place("ernakulam-lok-sabha")).toBe("/places/ernakulam-lok-sabha");
    expect(routes.place("ernakulam-lok-sabha", { election: "assembly-2021" })).toBe(
      "/places/ernakulam-lok-sabha?election=assembly-2021",
    );
  });
});

describe("routes.office", () => {
  it("puts an MLA's and an MP's v6 pages under their office", () => {
    expect(routes.office("mla", "v-e-abdul-gafoor")).toBe("/mla/v-e-abdul-gafoor");
    expect(routes.office("mp", "hibi-eden", "/position")).toBe("/mp/hibi-eden/position");
  });
});
