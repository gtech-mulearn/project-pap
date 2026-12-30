import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { addressLang, isUnknownDistrict, middleware, recordPageKey, V5_ROUTES, v6PlacePath } from "./middleware";
import { SECURITY_HEADERS } from "@/lib/security-headers";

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
    expect(V5_ROUTES.test("/candidate/v-e-abdul-gafoor/declaration")).toBe(false);
  });

  it("treats the person's other sub-pages as old addresses", () => {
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
    expect(recordPageKey("/ml/mp/hibi-eden/projects")).toEqual({ kind: "person", key: "hibi-eden", tab: "projects" });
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
    expect(await target("/candidate/mla/manifesto/piped-drinking-water")).toBe("/");
    expect(await target("/projects/drinking-water-pipeline-phase-1")).toBe("/");
    expect(await target("/source/kwa-alv-wo-2026-88", "lang=ml")).toBe("/ml");
  });
});

describe("/projects opens the list of works (#123)", () => {
  it.each([
    ["/projects", undefined, "/browse?category=money"],
    ["/projects/", undefined, "/browse?category=money"],
    ["/projects", "lang=ml", "/ml/browse?category=money"],
    ["/ml/projects", undefined, "/ml/browse?category=money"],
    ["/en/projects", "lang=ml", "/browse?category=money"],
    ["/projects?place=kalamassery", undefined, "/browse?place=kalamassery&category=money"],
    ["/ml/projects?year=2025&category=people", undefined, "/ml/browse?year=2025&category=money"],
  ])("%s (%s) → %s", async (path, cookie, to) => {
    const response = await middleware(new NextRequest(`http://localhost${path}`, cookie ? { headers: { cookie } } : undefined));
    const url = new URL(response.headers.get("location")!);
    const wanted = new URL(to, "http://localhost");
    expect(url.pathname).toBe(wanted.pathname);
    expect(Object.fromEntries(url.searchParams)).toEqual(Object.fromEntries(wanted.searchParams));
  });

  it("leaves a project's own page and a person's Projects tab alone", async () => {
    const response = await middleware(new NextRequest("http://localhost/ml/projects/pap-work%3Akl%2Fmplads%2F1"));
    expect(response.headers.get("location")).toBeNull();
  });
});

describe("/candidate/[slug]/declaration (#61)", () => {
  const person = (id: string, is_current: boolean) => ({ data: { id: `pap-person:${id}`, offices: [{ level: "mp", is_current }] } });
  const shared = (...ids: string[]) => ({
    status: 409,
    error: { code: "shared_slug", details: { people: ids.map((id) => ({ id: `pap-person:${id}` })) } },
  });
  const PEOPLE: Record<string, { status?: number; data?: unknown; error?: unknown }> = {
    "one-match": { data: { id: "pap-person:1", offices: [] } }, // a candidate who never held office
    "one-in-office": shared("past", "now"),
    "one-removed": shared("removed", "now"), // a record deleted since
    "none-in-office": shared("past", "past2"),
    "two-in-office": shared("now", "now2"),
    "too-many-requests": { status: 429, error: { code: "rate_limited" } },
    "half-read": shared("now", "broken"),
    "pap-person:past": person("past", false),
    "pap-person:past2": person("past2", false),
    "pap-person:now": person("now", true),
    "pap-person:now2": person("now2", true),
    "pap-person:broken": { status: 500, error: { code: "server_error" } },
  };
  const api = vi.fn(async (url: string | URL | Request) => {
    const key = decodeURIComponent(String(url).split("/people/")[1]);
    if (key === "api-down") throw new TypeError("fetch failed");
    const { status = 200, ...body } = PEOPLE[key] ?? { status: 404, error: { code: "not_found" } };
    return Response.json({ data: null, ...body }, { status });
  });
  /** Status and address of the redirect, or what the middleware renders instead. */
  const visit = async (path: string, cookie = "lang=en") => {
    vi.stubGlobal("fetch", api);
    const res = await middleware(new NextRequest(`http://localhost${path}`, { headers: { cookie } }));
    const to = res.headers.get("location");
    return to ? [res.status, to.replace("http://localhost", "")] : (res.headers.get("x-middleware-rewrite") ?? "next").replace("http://localhost", "");
  };
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["one match", "one-match", "/candidate/pap-person:1/declaration"],
    ["shared, one in office", "one-in-office", "/candidate/pap-person:now/declaration"],
    ["shared, one record gone", "one-removed", "/candidate/pap-person:now/declaration"],
    ["shared, several in office: Which person?", "two-in-office", "/member/two-in-office"],
    ["shared, none in office: search", "none-in-office", "/search?q=none+in+office"],
  ])("sends a slug on, in the address's language: %s", async (_, slug, to) => {
    const status = to.startsWith("/search") ? 307 : 301;
    expect(await visit(`/candidate/${slug}/declaration`)).toEqual([status, to]);
    expect(await visit(`/ml/candidate/${slug}/declaration/`)).toEqual([status, `/ml${to}`]);
    // The address decides the language, not the cookie.
    expect(await visit(`/candidate/${slug}/declaration`, "lang=ml")).toEqual([status, to]);
  });

  it("keeps the query string", async () => {
    expect(await visit("/ml/candidate/one-match/declaration?a=1&b=x%20y")).toEqual([301, "/ml/candidate/pap-person:1/declaration?a=1&b=x%20y"]);
  });

  it("answers the 404 page for a slug nobody has, sample people included", async () => {
    for (const slug of ["nobody", "mla"]) {
      expect(await visit(`/candidate/${slug}/declaration`)).toBe("/en/page-not-found");
      expect(await visit(`/ml/candidate/${slug}/declaration`)).toBe("/en/page-not-found");
    }
  });

  it("lets the page decide, never 404 or Home, when the API cannot be read", async () => {
    for (const slug of ["api-down", "too-many-requests", "half-read"]) {
      expect(await visit(`/candidate/${slug}/declaration`)).toBe(`/en/candidate/${slug}/declaration`);
      expect(await visit(`/ml/candidate/${slug}/declaration`)).toBe("next");
    }
  });

  it("leaves the ID address of a person on record alone", async () => {
    expect(await visit("/candidate/pap-person:now/declaration")).toBe("/en/candidate/pap-person:now/declaration");
    expect(await visit("/candidate/pap-person%3Anow/declaration")).toBe("/en/candidate/pap-person%3Anow/declaration");
    expect(await visit("/ml/candidate/pap-person:now/declaration")).toBe("next");
  });
});

describe("a real 404 for every address without a record (#64)", () => {
  const person = (id: string, level: string, is_current: boolean) => ({ id, offices: [{ level, role: level === "local_body_head" ? "mayor" : level, is_current }], manifestos: [{ id: "m1" }] });
  const RECORDS: Record<string, unknown> = {
    "/people/k-babu": person("pap-person:past", "mla", false),
    "/people/pap-person:past": person("pap-person:past", "mla", false),
    "/people/the-mla": person("pap-person:mla", "mla", true),
    "/people/the-mp": person("pap-person:mp", "mp", true),
    "/people/the-mayor": person("pap-person:mayor", "local_body_head", true),
    "/promises/pap-promise:a/b#1": { manifesto_id: "m1" },
    "/promises/pap-promise:other": { manifesto_id: "m2" },
    "/works/pap-work:kl/1": {},
    "/changes?order=newest&id=pap-work:kl/1&limit=20": [],
    "/contests/pap-contest:kl/1#ac:78": {},
    "/places?slug=paravur": [{ id: "ac:78", type: "assembly_constituency" }],
    "/places?slug=kochi-corporation": [{ id: "mc:1", type: "local_body" }],
    "/places?slug=nowhere": [],
  };
  const visit = async (path: string, headers = {}) => {
    vi.stubGlobal("fetch", async (url: string | URL | Request) => {
      const data = RECORDS[decodeURIComponent(String(url).split("/api/v1")[1])];
      return Response.json(data ? { data } : { data: null, error: { code: "not_found" } }, { status: data ? 200 : 404 });
    });
    const res = await middleware(new NextRequest(`http://localhost${path}`, { headers: { cookie: "lang=en", ...headers } }));
    const to = res.headers.get("location")?.replace("http://localhost", "");
    return to ?? (res.headers.get("x-middleware-rewrite")?.includes("/en/page-not-found") ? 404 : "page");
  };
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["/candidate/nobody", 404],
    ["/candidate/nobody/manifesto", 404],
    ["/candidate/pap-person:gone", 404],
    ["/candidate/pap-person:gone/manifesto", 404],
    ["/candidate/pap-person:gone/declaration", 404],
    ["/candidate/pap-person:past", "page"],
    ["/candidate/pap-person:past/manifesto", "page"],
    ["/candidate/pap-person:past/position", 404],
    // Out of office, by name: the person's address by ID. In office: their office's page (#54).
    ["/candidate/k-babu", "/candidate/pap-person:past"],
    ["/candidate/k-babu/manifesto?year=2021", "/candidate/pap-person:past/manifesto?year=2021"],
    ["/candidate/k-babu/funds", 404],
    ["/candidate/the-mla", "/mla/the-mla"],
    ["/candidate/the-mla/questions", "/mla/the-mla/questions"],
    ["/candidate/the-mayor", "/mayor/the-mayor"],
    ["/candidate/the-mayor/funds", 404],
    ["/candidate/pap-person:past/manifesto/pap-promise%3Aa%2Fb%231", "page"],
    ["/candidate/pap-person:past/manifesto/pap-promise%3Aother", 404], // someone else's promise
    ["/candidate/pap-person:past/manifesto/pap-promise%3Agone", 404],
    ["/projects/pap-work%3Akl%2F1", "page"],
    ["/projects/pap-work%3Agone", 404],
    ["/results/pap-contest%3Akl%2F1%23ac%3A78", "page"],
    ["/results/pap-contest%3Agone", 404],
    ["/places/kochi-corporation/funds", "page"],
    ["/places/paravur/funds", 404], // a seat has no funds page
    ["/places/nowhere/funds", 404],
    ["/mp/the-mp/funds", "page"],
    ["/mp/the-mp/questions", 404],
    ["/mayor/the-mayor", "page"],
    ["/mayor/the-mayor/position", 404],
    ["/changes", "page"],
    ["/changes?id=pap-work%3Akl%2F1", "page"],
    ["/changes?id=pap-work%3Agone", 404],
    ["/browse/nonsense", 404],
    ["/about", "page"],
  ])("%s → %s", async (path, answer) => {
    expect(await visit(path)).toBe(answer);
    expect(await visit(`/ml${path}`)).toBe(typeof answer === "string" && answer !== "page" ? `/ml${answer}` : answer);
  });

  it("asks the API nothing about a link's page that Next loads ahead", async () => {
    const api = vi.fn();
    vi.stubGlobal("fetch", api);
    for (const path of ["/projects/pap-work%3Akl%2F1", "/results/pap-contest%3Akl%2F1%23ac%3A78", "/candidate/pap-person:past", "/candidate/pap-person:past/manifesto/pap-promise%3Aother", "/places/kochi-corporation/funds"]) {
      const res = await middleware(new NextRequest(`http://localhost${path}?_rsc=1`, { headers: { cookie: "lang=en", "sec-fetch-dest": "empty", "sec-fetch-mode": "cors" } }));
      expect(res.headers.get("x-middleware-rewrite")).toContain(`/en${path}`);
    }
    expect(api).not.toHaveBeenCalled();
  });

  it("still checks a page opened through the offline worker, which sends it as a fetch", async () => {
    const worker = { "sec-fetch-dest": "empty", "sec-fetch-mode": "navigate" };
    for (const path of ["/projects/pap-work%3Agone", "/candidate/pap-person:gone", "/places/nowhere/funds"]) expect(await visit(path, worker)).toBe(404);
    expect(await visit("/projects/pap-work%3Akl%2F1", worker)).toBe("page");
  });

  it("covers Malayalam addresses that English sends Home as old ones", async () => {
    expect(await visit("/ml/source/not-a-hash")).toBe(404);
    expect(await visit("/ml/candidate/k-babu/nonsense")).toBe(404);
  });
});

describe("X-Robots-Tag (#122)", () => {
  afterEach(() => vi.unstubAllEnvs());
  const robots = async (url: string) => (await middleware(new NextRequest(url))).headers.get("X-Robots-Tag");
  // A rewritten page, a Malayalam page, a redirect and a 404.
  const paths = ["/", "/ml/about", "/places/kalamassery", "/district/nowhere"];

  it.each(paths)("keeps %s of a site with no PAP_SITE_URL, or another address, out of search engines", async (path) => {
    vi.stubEnv("PAP_SITE_URL", "");
    expect(await robots(`https://test.example${path}`)).toBe("noindex");
    vi.stubEnv("PAP_SITE_URL", "https://pap.example");
    expect(await robots(`https://test.example${path}`)).toBe("noindex");
  });

  it.each(paths)("lets the real site's %s be listed", async (path) => {
    vi.stubEnv("PAP_SITE_URL", "https://pap.example/");
    expect(await robots(`https://pap.example${path}`)).toBeNull();
  });
});

describe("security headers (#109)", () => {
  it.each(["/places/kalamassery", "/ml/projects", "/wards/x"])("are on the redirect from %s", async (path) => {
    const res = await middleware(new NextRequest(`https://test.example${path}`));
    expect(res.status).toBe(301);
    for (const { key, value } of SECURITY_HEADERS) expect(res.headers.get(key)).toBe(value);
  });
});

describe("moved addresses (#54)", () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each([
    ["/mla/an-mp", "/mp/an-mp"],
    ["/ml/mla/an-mp/funds?a=1", "/ml/mp/an-mp/funds?a=1"],
    ["/mp/an-mp", null],
    ["/place/alangad", "/place/alangad-grama-panchayat"],
    ["/ml/ward/alangad-ward-2?a=1", "/ml/ward/alangad-grama-panchayat-2025-ward-2?a=1"],
    ["/ward/alangad-grama-panchayat-ward-2", "/ward/alangad-grama-panchayat-2025-ward-2"],
    ["/wards/alangad-ward-2", "/ward/alangad-grama-panchayat-2025-ward-2"],
    ["/ward/alangad-grama-panchayat-2025-ward-2", null],
  ])("%s → %s, a 301 the browser does not keep", async (path, to) => {
    vi.stubGlobal("fetch", async (url: string) => {
      const slug = new URL(url).searchParams.get("slug");
      if (url.includes("/wards")) return Response.json({ data: [2020, 2025].map((year) => ({ id: `gp:1/delimitation:${year}/ward:2` })) });
      const places = slug === "alangad-grama-panchayat" ? [{ id: "gp:1", type: "local_body", slug }] : [];
      return Response.json({ data: url.includes("/people/") ? { offices: [{ level: "mp", role: "mp", is_current: true }] } : places });
    });
    const res = await middleware(new NextRequest(`http://localhost${path}`));
    expect(res.headers.get("location")).toBe(to && `http://localhost${to}`);
    if (to) expect([res.status, res.headers.get("cache-control")]).toEqual([301, "no-store"]);
  });
});
