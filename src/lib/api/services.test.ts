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
const { isSharedSlug, officeHoldersByKey, sharedPersonSlugs } = await import("./services");

const office = (level: string, is_current = true) => ({ level, is_current, role: level, place: { id: `p-${level}` } });
const person = (id: string, offices: unknown[]) => ({ id, slug: "anwar-sadath", name: { en: { value: id } }, photo: null, offices });
const shared = (ids: string[]) =>
  new ApiError(409, "shared_slug", "More than one person has this slug.", "/people/x", { people: ids.map((id) => ({ id })) });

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
    expect(await sharedPersonSlugs(["seena", null, "seena"])).toEqual(new Set(["seena"]));
  });
});
