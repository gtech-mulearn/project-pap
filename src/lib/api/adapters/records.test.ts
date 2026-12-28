import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ getPerson: vi.fn(), listManifestos: vi.fn(), listPromises: vi.fn(), getPromise: vi.fn() }));
vi.mock("../services", async (original) => ({ ...(await original<object>()), ...api }));
vi.mock("./person", () => ({ loadPerson: async (id: string) => ({ id, slug: "hibi-eden", name: { en: "Hibi Eden", ml: "" }, parents: [], chain: [] }) }));

const { loadManifesto, loadPromise } = await import("./records");

const manifesto = (id: string, via: "own" | "party" | "front", year: number) => ({
  id,
  via,
  title: null,
  issuer: { id, name: { en: id }, kind: via === "own" ? "person" : via },
  election: { id: `e-${year}`, name: {}, year },
  through_party: via === "own" ? null : { id: "pap-party:in/inc", name: null, short_name: { en: "INC" } },
  through_front: via === "front" ? { id: "pap-front:in/udf", name: null, short_name: { en: "UDF" } } : null,
});
const promise = (manifesto_id: string) => ({ id: `p-${manifesto_id}`, manifesto_id, text: null, topic: null, status: "no_record", evidence: [] });

describe("whose manifesto a record page shows (#38)", () => {
  beforeEach(() => {
    api.getPerson.mockResolvedValue({
      id: "x",
      elections: [],
      manifestos: [manifesto("own", "own", 2019), manifesto("inc", "party", 2024), manifesto("udf", "front", 2021)],
    });
    api.listManifestos.mockResolvedValue([]);
    api.listPromises.mockImplementation(async (_place: unknown, id: string) => [promise(id)]);
    api.getPromise.mockImplementation(async (id: string) => promise(id.slice(2)));
  });

  it("names the party or front on the manifesto page, and nobody for the person's own", async () => {
    expect((await loadManifesto("x", "2024"))?.front?.en).toBe("INC");
    expect((await loadManifesto("x", "2021"))?.front?.en).toBe("UDF");
    expect((await loadManifesto("x", "2019"))?.front).toBeUndefined();
  });

  it("names it on the promise page from the promise's own manifesto", async () => {
    expect((await loadPromise("x", "p-inc"))?.front?.en).toBe("INC");
    expect((await loadPromise("x", "p-udf"))?.front?.en).toBe("UDF");
    expect((await loadPromise("x", "p-own"))?.front).toBeUndefined();
    expect(await loadPromise("x", "p-other")).toBeNull();
  });
});
