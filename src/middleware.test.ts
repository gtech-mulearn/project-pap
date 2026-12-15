import { describe, expect, it } from "vitest";
import { V5_ROUTES } from "./middleware";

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
    expect(V5_ROUTES.test("/places/kalamassery")).toBe(true);
    expect(V5_ROUTES.test("/projects")).toBe(true);
  });
});
