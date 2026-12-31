import { afterEach, describe, expect, it, vi } from "vitest";

/** The fake API: each test sets how a path answers; `calls` counts the requests. */
type Answer = (path: string, query?: Record<string, unknown>) => Promise<unknown>;
const api = vi.hoisted(() => ({ answer: (async () => ({})) as Answer, calls: 0 }));
vi.mock("@/lib/api/client", async (original) => ({
  ...(await original<typeof import("@/lib/api/client")>()),
  apiGet: (path: string, query?: Record<string, unknown>) => (api.calls++, api.answer(path, query)),
}));

const { ApiError } = await import("@/lib/api/client");
const { isKnownParty, isKnownPerson, isKnownPlace, isKnownSource, isKnownWard, movedPlace } = await import("./known-pages");

const notFound = (path: string) => new ApiError(404, "not_found", "Not found.", path);
const office = (level: string, is_current: boolean) => ({ level, is_current });

describe("isKnownSource", () => {
  it("is false for a source the API answers 404 for, true for one it finds, and asks once per source", async () => {
    api.calls = 0;
    api.answer = async (path) => {
      if (path === "/records/000000000000") throw notFound(path);
      return {};
    };
    expect(await isKnownSource("000000000000")).toBe(false);
    expect(await isKnownSource("afc322dfed26")).toBe(true);
    expect(await isKnownSource("AFC322DFED26")).toBe(true);
    expect(api.calls).toBe(2);
  });

  it("lets the page decide (null) when the API cannot be read, and does not keep that answer", async () => {
    api.calls = 0;
    api.answer = async (path) => {
      throw new ApiError(0, "network", "down", path);
    };
    expect(await isKnownSource("111111111111")).toBeNull();
    expect(await isKnownSource("111111111111")).toBeNull();
    expect(api.calls).toBe(2);
  });
});

describe("isKnownPerson", () => {
  it("asks GET /people/{key} once: someone in office now is known, a former holder or an unknown key is not", async () => {
    api.calls = 0;
    api.answer = async (path) => {
      if (path === "/people/hibi-eden") return { offices: [office("mp", true)] };
      if (path === "/people/pap-person%3Aold") return { offices: [office("mla", false)] };
      throw notFound(path);
    };
    expect(await isKnownPerson("hibi-eden")).toBe("mp");
    expect(await isKnownPerson("hibi-eden")).toBe("mp");
    expect(await isKnownPerson("pap-person:old")).toBe(false);
    expect(await isKnownPerson("not-a-person")).toBe(false);
    expect(api.calls).toBe(3);
  });

  it("knows a slug two people share (409 shared_slug): the page answers Which person?", async () => {
    api.answer = async (path) => {
      throw new ApiError(409, "shared_slug", "More than one person has this slug.", path);
    };
    expect(await isKnownPerson("seena")).toBe(true);
  });
});

describe("a slow API (#236)", () => {
  afterEach(() => vi.useRealTimers());

  it("still learns that a person is unknown when the answer takes 3 seconds, and gives up on one that never comes", async () => {
    vi.useFakeTimers();
    api.answer = (path) => new Promise((_, fail) => setTimeout(() => fail(notFound(path)), 3000));
    const unknown = isKnownPerson("nobody-here");
    await vi.advanceTimersByTimeAsync(3000);
    expect(await unknown).toBe(false);
    api.answer = () => new Promise(() => {});
    const silent = isKnownPerson("nobody-knows");
    await vi.advanceTimersByTimeAsync(5000);
    expect(await silent).toBeNull();
  });
});

describe("movedPlace (#54)", () => {
  it("finds the one local body whose slug gained its kind, and its wards", async () => {
    const bodies = ["alangad-grama-panchayat", "twice-municipality", "twice-corporation"];
    api.answer = async (path, query) =>
      path === "/places/gp:1/wards"
        ? [2020, 2025].map((year) => ({ id: `gp:1/delimitation:${year}/ward:11` }))
        : bodies.filter((slug) => slug === query?.slug).map((slug) => ({ id: "gp:1", slug, type: "local_body" }));
    expect(await movedPlace("place", "alangad")).toBe("/place/alangad-grama-panchayat");
    // An address without a year goes to the newest delimitation (#58).
    expect(await movedPlace("ward", "alangad-ward-11")).toBe("/ward/alangad-grama-panchayat-2025-ward-11");
    expect(await movedPlace("ward", "alangad-grama-panchayat-ward-11")).toBe("/ward/alangad-grama-panchayat-2025-ward-11");
    expect(await movedPlace("ward", "alangad-grama-panchayat-2025-ward-11")).toBe(false);
    expect(await movedPlace("ward", "alangad-ward-12")).toBe(false);
    expect(await movedPlace("place", "twice")).toBe(false);
    expect(await movedPlace("place", "nowhere")).toBe(false);
    expect(await movedPlace("ward", "alangad")).toBe(false);
  });

  it("looks for no new name when the local body still has this one: the ward is missing, not moved", async () => {
    const asked: unknown[] = [];
    api.answer = async (path, query) =>
      path.endsWith("/wards") ? [] : (asked.push(query?.slug), [{ id: "mty:1", slug: "eloor", type: "local_body" }]);
    expect(await movedPlace("ward", "eloor-ward-99")).toBe(false);
    expect(asked).toEqual(["eloor"]);
  });
});

describe("isKnownPlace and isKnownWard", () => {
  const places: Record<string, { id: string; type: string }[]> = {
    kalamassery: [{ id: "ac:77", type: "assembly_constituency" }],
    ernakulam: [
      { id: "ac:82", type: "assembly_constituency" },
      { id: "pc:12", type: "lok_sabha_constituency" },
    ],
    "kalamassery-municipality": [{ id: "mty:252224", type: "local_body" }],
  };
  const answer: Answer = async (path, query) => {
    if (path === "/places") return places[String(query?.slug)] ?? [];
    if (path === "/places/mty:252224/wards") return ["2020/ward:42", "2025/ward:1", "2025/ward:42"].map((w) => ({ id: `mty:252224/delimitation:${w}` }));
    throw notFound(path);
  };

  it("finds a seat or local body by GET /places?slug=, and a Lok Sabha seat by its -lok-sabha address", async () => {
    api.answer = answer;
    expect(await isKnownPlace("kalamassery")).toBe(true);
    expect(await isKnownPlace("ernakulam-lok-sabha")).toBe(true);
    expect(await isKnownPlace("kalamassery-lok-sabha")).toBe(false);
    expect(await isKnownPlace("not-a-place")).toBe(false);
  });

  it("knows a ward only when its local body has that number in that year", async () => {
    api.answer = answer;
    expect(await isKnownWard("kalamassery-municipality-2025-ward-42")).toBe(true);
    expect(await isKnownWard("kalamassery-municipality-2020-ward-42")).toBe(true);
    expect(await isKnownWard("kalamassery-municipality-2020-ward-1")).toBe(false);
    expect(await isKnownWard("kalamassery-municipality-2025-ward-999")).toBe(false);
    expect(await isKnownWard("kalamassery-municipality-ward-42")).toBe(false); // moved, not a page
    // An assembly seat has no wards.
    expect(await isKnownWard("kalamassery-2025-ward-1")).toBe(false);
    expect(await isKnownWard("no-number")).toBe(false);
  });
});

describe("isKnownParty", () => {
  it("looks the slug up in GET /parties", async () => {
    api.answer = async () => [{ slug: "inc" }, { slug: "udf" }];
    expect(await isKnownParty("udf")).toBe(true);
    expect(await isKnownParty("nope")).toBe(false);
  });
});
