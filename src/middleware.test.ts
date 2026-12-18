import { describe, expect, it } from "vitest";
import { isUnknownDistrict, V5_ROUTES, v6PlacePath, v6Replacement } from "./middleware";

describe("V5_ROUTES", () => {
  it("leaves the MLA and MP pages to v6", () => {
    expect(V5_ROUTES.test("/mla/v-e-abdul-gafoor")).toBe(false);
    expect(V5_ROUTES.test("/mla/v-e-abdul-gafoor/funds")).toBe(false);
    expect(V5_ROUTES.test("/mp/hibi-eden/position")).toBe(false);
  });

  it("leaves the old person overview and its v6 tabs to v6, which redirects them", () => {
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor")).toBe(false);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/position")).toBe(false);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/manifesto")).toBe(false);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/projects")).toBe(false);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/funds")).toBe(false);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/sources")).toBe(false);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/questions")).toBe(false);
  });

  it("keeps the person's other tabs on the v5 pages", () => {
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/declaration")).toBe(true);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/manifesto/water")).toBe(true);
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/positions")).toBe(true);
    expect(V5_ROUTES.test("/projects")).toBe(true);
  });

  it("serves an API person's own page (councillor, candidate, former MLA) on v6", () => {
    expect(V5_ROUTES.test("/candidate/pap-person:01a241c1-dad1-7b17-a87a-c9f50da37db8")).toBe(false);
    expect(V5_ROUTES.test("/candidate/pap-person%3A01a241c1-dad1-7b17-a87a-c9f50da37db8")).toBe(false);
    expect(V5_ROUTES.test("/candidate/pap-person:01a241c1-dad1-7b17-a87a-c9f50da37db8/manifesto")).toBe(false);
  });

  it("moves the old place and ward pages to v6, but not a place's funds page", () => {
    expect(v6PlacePath("/places/kalamassery")).toBe("/place/kalamassery");
    expect(v6PlacePath("/wards/kunnukara-ward-12/")).toBe("/ward/kunnukara-ward-12");
    expect(v6PlacePath("/places/kalamassery/funds")).toBeNull();
    expect(v6PlacePath("/place/kalamassery")).toBeNull();
  });

  it("sends what is left of v5 to its v6 replacement", () => {
    const none = new URLSearchParams();
    expect(v6Replacement("/projects", new URLSearchParams("place=kalamassery"))).toBe("/place/kalamassery");
    expect(v6Replacement("/projects", none)).toBe("/district/ernakulam");
    expect(v6Replacement("/browse", new URLSearchParams("election=assembly-2021"))).toBe("/district/ernakulam");
    expect(v6Replacement("/candidate/mla/declaration", none)).toBe("/");
  });

  it("sends only a district that does not exist to the 404", () => {
    expect(isUnknownDistrict("/district/atlantis")).toBe(true);
    expect(isUnknownDistrict("/ml/district/atlantis/")).toBe(true);
    expect(isUnknownDistrict("/district/ernakulam")).toBe(false);
    expect(isUnknownDistrict("/en/district/kollam")).toBe(false);
    expect(isUnknownDistrict("/mla/atlantis")).toBe(false);
  });
});
