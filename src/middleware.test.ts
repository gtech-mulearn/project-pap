import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { addressLang, isUnknownDistrict, middleware, recordPageKey, V5_ROUTES, v6PlacePath, v6Replacement } from "./middleware";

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

  it("treats the person's other sub-pages as old addresses", () => {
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

  it("serves Browse on v6 (#137)", () => {
    expect(V5_ROUTES.test("/browse")).toBe(false);
  });

  it("sends what is left of v5 to its v6 replacement", () => {
    const none = new URLSearchParams();
    expect(v6Replacement("/projects", new URLSearchParams("place=kalamassery"))).toBe("/place/kalamassery");
    expect(v6Replacement("/projects", none)).toBe("/district/ernakulam");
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

describe("recordPageKey", () => {
  it("reads the slug of every person page and its tabs, in either language", () => {
    expect(recordPageKey("/mla/v-e-abdul-gafoor")).toEqual({ kind: "person", key: "v-e-abdul-gafoor" });
    expect(recordPageKey("/party/inc")).toEqual({ kind: "party", key: "inc" });
    expect(recordPageKey("/ml/party/con-s")).toEqual({ kind: "party", key: "con-s" });
    expect(recordPageKey("/ml/promise/pap-promise%3Aeci%2Fkl%23pap-front%3Ain%2Fudf%40ml%23873")).toEqual({ kind: "promise", key: "pap-promise:eci/kl#pap-front:in/udf@ml#873" });
    expect(recordPageKey("/ml/mp/hibi-eden/projects")).toEqual({ kind: "person", key: "hibi-eden" });
    expect(recordPageKey("/en/councillor/siji-gireesh/")).toEqual({ kind: "person", key: "siji-gireesh" });
    expect(recordPageKey("/member/pap-person%3A01a241c1")).toEqual({ kind: "person", key: "pap-person:01a241c1" });
  });

  it("reads place and ward pages", () => {
    expect(recordPageKey("/place/kalamassery")).toEqual({ kind: "place", key: "kalamassery" });
    expect(recordPageKey("/ml/place/ernakulam-lok-sabha")).toEqual({ kind: "place", key: "ernakulam-lok-sabha" });
    expect(recordPageKey("/ward/kalamassery-municipality-ward-1")).toEqual({ kind: "ward", key: "kalamassery-municipality-ward-1" });
  });

  it("reads source pages by their 12-character hash", () => {
    expect(recordPageKey("/source/afc322dfed26")).toEqual({ kind: "source", key: "afc322dfed26" });
    expect(recordPageKey("/ml/source/AFC322DFED26/")).toEqual({ kind: "source", key: "afc322dfed26" });
    expect(recordPageKey("/source/kwa-alv-wo-2026-88")).toBeNull();
    expect(recordPageKey("/source/afc322dfed2")).toBeNull();
  });

  it("ignores other pages", () => {
    expect(recordPageKey("/district/ernakulam")).toBeNull();
    expect(recordPageKey("/mla")).toBeNull();
    expect(recordPageKey("/mla/a/b/c")).toBeNull();
    expect(recordPageKey("/place/kalamassery/funds")).toBeNull();
  });
});

describe("addressLang", () => {
  it("is Malayalam only under /ml, so a /ml/… 404 is shown in Malayalam", () => {
    expect(addressLang("/ml")).toBe("ml");
    expect(addressLang("/ml/mp/not-a-person")).toBe("ml");
    expect(addressLang("/mp/not-a-person")).toBe("en");
    expect(addressLang("/en/about")).toBe("en");
    expect(addressLang("/mlx/page")).toBe("en");
  });
});

describe("language cookie", () => {
  const visit = (path: string, cookie?: string) =>
    middleware(new NextRequest(`http://localhost${path}`, cookie ? { headers: { cookie } } : undefined));

  it("writes the address's language when the cookie differs, and not when it already matches", async () => {
    expect((await visit("/ml/about")).cookies.get("lang")?.value).toBe("ml");
    expect((await visit("/about", "lang=ml")).cookies.get("lang")?.value).toBe("en");
    // A cookie on a Server Action's answer re-renders the page (it reset the Manifesto tab's "Show more").
    expect((await visit("/about", "lang=en")).headers.get("set-cookie")).toBeNull();
  });
});

describe("old addresses (#127)", () => {
  const target = async (path: string, cookie?: string) => {
    const response = await middleware(new NextRequest(`http://localhost${path}`, cookie ? { headers: { cookie } } : undefined));
    return response.headers.get("location")?.replace("http://localhost", "");
  };

  it("still redirect now that their pages are deleted", async () => {
    expect(await target("/places/kalamassery")).toBe("/place/kalamassery");
    expect(await target("/wards/kunnukara-ward-12", "lang=ml")).toBe("/ml/ward/kunnukara-ward-12");
    expect(await target("/projects?place=kalamassery")).toBe("/place/kalamassery");
    expect(await target("/projects", "lang=ml")).toBe("/ml/district/ernakulam");
    expect(await target("/projects/drinking-water-pipeline-phase-1")).toBe("/");
    expect(await target("/candidate/mla/declaration")).toBe("/");
    expect(await target("/source/kwa-alv-wo-2026-88", "lang=ml")).toBe("/ml");
  });
});
