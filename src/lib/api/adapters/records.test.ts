import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  getPerson: vi.fn(),
  listManifestos: vi.fn(),
  listPromises: vi.fn(),
  getPromise: vi.fn(),
  getWork: vi.fn(),
  getWorkRating: vi.fn(),
  placeIndex: vi.fn(),
}));
vi.mock("../services", async (original) => ({ ...(await original<object>()), ...api }));
vi.mock("./person", () => ({ loadPerson: async (id: string) => ({ id, slug: "hibi-eden", name: { en: "Hibi Eden", ml: "" }, parents: [], chain: [] }) }));

const { amountSource, loadManifesto, loadProject, loadPromise } = await import("./records");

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

describe("the document behind a project's amount (#63)", () => {
  const event = (type: string, value: number | null, source: string) => ({
    type,
    stage: null,
    on: null,
    order_reference: null,
    amount_paise: value === null ? null : { value, source, source_url: null, claim_id: "c", verified: true },
    source,
    source_card: null,
  });
  // Shaped like ws-mp353-2024-2025-145306: sanction, completion (no amount), payment of the same amount.
  const trail = [event("administrative_sanction", 7041400, "9a01a6a3f8cd"), event("completion_report", null, "efd6aaaf43ba"), event("other_payment", 7041400, "63de0221cd6e")];

  it("is the order that states the sanctioned amount, not a payment of the same amount", () => {
    expect(amountSource(trail, ["administrative_sanction", "revised_order"], 7041400)).toBe("9a01a6a3f8cd");
  });

  it("is the latest order when a revised order restates the amount", () => {
    const revised = [...trail, event("revised_order", 7041400, "111111111111")];
    expect(amountSource(revised, ["administrative_sanction", "revised_order"], 7041400)).toBe("111111111111");
  });

  it("is none for a sum of several releases, or when the amount or trail is missing", () => {
    const releases = [event("release", 300, "aaaaaaaaaaaa"), event("release", 200, "bbbbbbbbbbbb")];
    expect(amountSource(releases, ["release"], 500)).toBeUndefined();
    expect(amountSource(releases, ["release"], null)).toBeUndefined();
    expect(amountSource(undefined, ["release"], 500)).toBeUndefined();
  });
});

describe("who approved a work (#95)", () => {
  it("names no approver when the sanction document is only published by MoSPI", async () => {
    const mospi = { en: "Ministry of Statistics and Programme Implementation (MoSPI)" };
    api.getWork.mockResolvedValue({
      id: "pap-work:kl/mplads/ws-mp352-2025-2026-163423",
      title: null,
      status: "completed",
      sanctioned_paise: 87317900,
      proposed_by: null,
      carried_out_by: { en: "ERNAKULAM(DISTRICT COLLECTOR ERNAKULAM_IDA)" },
      places: [],
      site_checks: [],
      sources: [],
      paper_trail: [
        { type: "administrative_sanction", on: "2025-10-31", source: "9a01a6a3f8cd", source_card: { title: { en: "MPLADS" }, issued_by: mospi } },
      ],
    });
    api.getWorkRating.mockResolvedValue(null);
    api.placeIndex.mockResolvedValue({ byId: new Map() });
    const project = await loadProject("pap-work:kl/mplads/ws-mp352-2025-2026-163423");
    expect(project?.steps?.approved).toBeNull();
    expect(project?.steps?.carried?.en).toBe("ERNAKULAM(DISTRICT COLLECTOR ERNAKULAM_IDA)");
  });
});
