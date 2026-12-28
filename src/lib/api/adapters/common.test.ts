import { describe, expect, it } from "vitest";
import type { ManifestoApi, PersonDetail } from "../types";
import { joinParts, ofTerm, personHref, theirManifestos } from "./common";

describe("ofTerm", () => {
  const rows = [
    { id: "a", level: "mla", term: "2021" },
    { id: "b", level: "mla", term: "2026" },
    { id: "c", level: "mp", term: "2021" },
    { id: "d", level: "mla", term: "2021" }, // a by-election in the same term
    { id: "e", level: "mla", term: null },
    { id: "f", level: "minister", term: "2021" }, // a level outside Level (the API's wider office levels)
  ];

  it("keeps the rows of one level and term, in the API's order (by-elections included)", () => {
    expect(ofTerm(rows, "mla", "2021").map((r) => r.id)).toEqual(["a", "d"]);
    expect(ofTerm(rows, "mp", "2021").map((r) => r.id)).toEqual(["c"]);
  });

  it("drops overlapping terms, rows without a term and other levels", () => {
    expect(ofTerm(rows, "mla", "2026").map((r) => r.id)).toEqual(["b"]);
    expect(ofTerm(rows, "ward_member", "2021")).toEqual([]);
    expect(ofTerm([], "mla", "2021")).toEqual([]);
  });
});

describe("joinParts", () => {
  const parts = [
    { en: "Assembly", ml: "നിയമസഭ" },
    { en: "6 local bodies", ml: "6 തദ്ദേശ സ്ഥാപനങ്ങൾ" },
  ];

  it('joins each language with " · " by default', () => {
    expect(joinParts(parts)).toEqual({ en: "Assembly · 6 local bodies", ml: "നിയമസഭ · 6 തദ്ദേശ സ്ഥാപനങ്ങൾ" });
  });

  it("takes a custom separator (a list of names)", () => {
    const names = [
      { en: "P.T. Thomas", ml: "പി.ടി. തോമസ്" },
      { en: "Uma Thomas", ml: "ഉമ തോമസ്" },
    ];
    expect(joinParts(names, ", ")).toEqual({ en: "P.T. Thomas, Uma Thomas", ml: "പി.ടി. തോമസ്, ഉമ തോമസ്" });
  });

  it("returns one part as is and nothing as empty strings", () => {
    expect(joinParts([parts[0]])).toEqual(parts[0]);
    expect(joinParts([])).toEqual({ en: "", ml: "" });
  });
});

describe("personHref", () => {
  const person = { id: "pap-person:01", slug: "v-e-abdul-gafoor" };
  it("links a sitting MLA or MP to their page under the office", () => {
    expect(personHref(person, { level: "mla", is_current: true })).toBe("/mla/v-e-abdul-gafoor");
    expect(personHref({ ...person, slug: "hibi-eden" }, { level: "mp" })).toBe("/mp/hibi-eden");
  });

  it("links a sitting local body head to their page under their role", () => {
    const head = { id: "pap-person:02", slug: "jamal-manakkadan" };
    expect(personHref(head, { level: "local_body_head", role: "chairperson" })).toBe("/chairperson/jamal-manakkadan");
    expect(personHref(head, { level: "local_body_head", role: "mayor" })).toBe("/mayor/jamal-manakkadan");
    expect(personHref(head, { level: "local_body_head", role: "vice_president" })).toBe("/candidate/pap-person:02");
    expect(personHref(head, { level: "ward_member", role: "councillor" })).toBe("/councillor/jamal-manakkadan");
    expect(personHref(head, { level: "ward_member", role: "ward_member" })).toBe("/member/jamal-manakkadan");
  });

  it("keeps the person route for anyone else", () => {
    expect(personHref(person, { level: "mla", is_current: false })).toBe("/candidate/pap-person:01");
    expect(personHref(person, { level: "ward_member" })).toBe("/candidate/pap-person:01");
  });

  it("opens an office page by API ID when the slug is missing or shared", () => {
    expect(personHref({ id: "pap-person:01" }, { level: "mla" })).toBe("/mla/pap-person:01");
    expect(personHref({ id: "pap-person:02", slug: "sindhu" }, { level: "ward_member", role: "ward_member" }, new Set(["sindhu"]))).toBe(
      "/member/pap-person:02",
    );
  });
});

describe("theirManifestos", () => {
  const manifesto = (id: string, election: string, issuer: string) =>
    ({ id, election: { id: election, name: {}, year: 2019 }, issuer: { id: issuer, name: null, kind: "party" } }) as ManifestoApi;
  const person = {
    id: "pap-person:hibi",
    elections: [{ election: { id: "pc-2019" }, party: { value: { id: "pap-party:in/inc" } } }],
  } as unknown as Pick<PersonDetail, "id" | "elections">;

  it("keeps manifestos of an election they stood in, issued by them or the party they stood for", () => {
    const all = [
      manifesto("inc-2019", "pc-2019", "pap-party:in/inc"),
      manifesto("inc-2024", "pc-2024", "pap-party:in/inc"), // an election they did not stand in (here)
      manifesto("bjp-2019", "pc-2019", "pap-party:in/bjp"), // another party
      manifesto("udf-2019", "pc-2019", "pap-front:in/udf"), // a front: membership is not public
      manifesto("own-2019", "pc-2019", "pap-person:hibi"),
    ];
    expect(theirManifestos(person, all).map((m) => m.id)).toEqual(["inc-2019", "own-2019"]);
  });

  it("uses the person's own manifestos list when the API sends it, a front's included (#38)", () => {
    const udf = { ...manifesto("udf-2026", "ac-2026", "pap-front:in/udf"), via: "front", through_party: null, through_front: null };
    const withField = { ...person, manifestos: [udf] } as unknown as Parameters<typeof theirManifestos>[0];
    expect(theirManifestos(withField, [manifesto("inc-2019", "pc-2019", "pap-party:in/inc")]).map((m) => m.id)).toEqual(["udf-2026"]);
    expect(theirManifestos({ ...withField, manifestos: [] }, [manifesto("inc-2019", "pc-2019", "pap-party:in/inc")])).toEqual([]);
  });
});
