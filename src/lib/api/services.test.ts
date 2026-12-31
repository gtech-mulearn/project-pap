import { describe, expect, it, vi } from "vitest";

/** The fake API: each test sets how a path answers. */
type Answer = (path: string) => Promise<unknown>;
const api = vi.hoisted(() => ({ answer: (async () => ({})) as Answer, paths: [] as string[] }));
vi.mock("./client", async (original) => {
  const real = await original<typeof import("./client")>();
  const apiGet = (path: string) => (api.paths.push(path), api.answer(path));
  return {
    ...real,
    apiGet,
    apiGetOrNull: async (path: string) => {
      try {
        return await apiGet(path);
      } catch (err) {
        if (err instanceof real.ApiError && err.isNotFound) return null;
        throw err;
      }
    },
  };
});

const { ApiError } = await import("./client");
const { findPlaceBySlug, findWardBySlug, isSharedSlug, officeHoldersByKey, sharedPersonSlugs } = await import("./services");

const office = (level: string, is_current = true) => ({ level, is_current, role: level, place: { id: `p-${level}` } });
const person = (id: string, offices: unknown[]) => ({ id, slug: "anwar-sadath", name: { en: { value: id } }, photo: null, offices });
const shared = (ids: string[]) =>
  new ApiError(409, "shared_slug", "More than one person has this slug.", "/people/x", { people: ids.map((id) => ({ id })) });

describe("places by slug", () => {
  const AC = { id: "ac", type: "assembly_constituency", slug: "ernakulam" };
  const PC = { id: "pc", type: "lok_sabha_constituency", slug: "ernakulam" };
  const GP = { id: "gp", type: "local_body", slug: "alangad" };
  const WARD = { id: "gp/delimitation:2025/ward:1", number: 1 };

  it("reads only the places with the slug, and tells the two kinds of seat apart", async () => {
    api.paths = [];
    api.answer = async () => [PC, AC];
    expect(await findPlaceBySlug("ernakulam")).toEqual(AC);
    expect(await findPlaceBySlug("ernakulam-lok-sabha")).toEqual(PC);
    expect(new Set(api.paths)).toEqual(new Set(["/places"]));
    api.answer = async () => [];
    expect(await findPlaceBySlug("nowhere")).toBeNull();
  });

  it("finds a ward through its local body", async () => {
    api.answer = async (path) => (path === "/places" ? [GP] : [WARD]);
    expect(await findWardBySlug("alangad-2025-ward-1")).toEqual({ localBody: GP, ward: WARD });
    expect(await findWardBySlug("alangad-2025-ward-2")).toBeNull();
  });
});

describe("officeHoldersByKey", () => {
  it("reads one person by slug, current seat offices only, head before ward member", async () => {
    api.answer = async () =>
      person("pap-person:1", [office("ward_member"), office("mla", false), office("local_body_head"), office("minister")]);
    const rows = await officeHoldersByKey("seena");
    expect(rows.map((r) => r.level)).toEqual(["local_body_head", "ward_member"]);
    expect(rows[0].person).toEqual({ id: "pap-person:1", name: { en: "pap-person:1" }, slug: "anwar-sadath", photo: null });
  });

  it("is empty for an unknown key", async () => {
    api.answer = async (path) => {
      throw new ApiError(404, "not_found", "Not found.", path);
    };
    expect(await officeHoldersByKey("nobody")).toEqual([]);
  });

  it("on 409 shared_slug reads each record: a duplicate with no office does not hide the one in office", async () => {
    api.paths = [];
    api.answer = async (path) => {
      if (path === "/people/anwar-sadath") throw shared(["pap-person:a", "pap-person:b"]);
      return path.endsWith("a") ? person("pap-person:a", [office("mla")]) : person("pap-person:b", []);
    };
    const rows = await officeHoldersByKey("anwar-sadath");
    expect(rows.map((r) => r.person.id)).toEqual(["pap-person:a"]);
    expect(await isSharedSlug("anwar-sadath")).toBe(false);
    expect(api.paths).toContain("/people/pap-person%3Aa");
  });

  it("calls a slug shared when two records behind it hold an office", async () => {
    api.answer = async (path) => {
      if (path === "/people/seena") throw shared(["pap-person:a", "pap-person:b"]);
      return person(path.endsWith("a") ? "pap-person:a" : "pap-person:b", [office("ward_member")]);
    };
    expect(await isSharedSlug("seena")).toBe(true);
    expect(await sharedPersonSlugs([{ slug: "seena" }, null, { slug: "seena" }])).toEqual(new Set(["seena"]));
  });

  it("takes the row's own word on a shared slug, and asks only about rows without it (#228)", async () => {
    api.paths = [];
    api.answer = async () => person("pap-person:c", [office("mla")]);
    const rows = [{ slug: "sindhu", slug_is_shared: true }, { slug: "hibi-eden", slug_is_shared: false }, { slug: "old-answer" }];
    expect(await sharedPersonSlugs(rows)).toEqual(new Set(["sindhu"]));
    expect(api.paths).toEqual(["/people/old-answer"]);
  });
});
