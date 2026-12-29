import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import mockApi from "../../../e2e/mock-api/fixtures.json";
import { partyFromApi, partyText } from "@/data/parties";
import type { Fact, PartyRefApi, Representative } from "@/lib/api/types";
import { personRow } from "@/lib/api/adapters/common";

const listed = mockApi["/parties"].data;

describe("partyFromApi", () => {
  it("gives every party its short name and nothing else", () => {
    expect(listed.length).toBeGreaterThan(5);
    for (const { id, short_name } of listed) expect(partyFromApi({ id, short_name })).toEqual({ short: short_name });
  });

  it("shows an independent as IND only when the API says so", () => {
    expect(partyFromApi({ id: null, independent: true })).toEqual({ short: { en: "IND" }, status: "independent" });
  });

  it("does not take a null id as independent: the party is not on record", () => {
    for (const party of [{ id: null, independent: false }, { id: null }]) {
      expect(partyFromApi(party)).toEqual({ short: { en: "—" }, status: "not_on_record" });
    }
  });

  it("never makes a name out of the ID when a party or front has no short name", () => {
    for (const id of ["pap-party:in/a_b", "pap-front:in/a"]) {
      for (const short_name of [undefined, null, {}, { en: "" }, { en: " ", ml: "" }]) {
        expect(partyFromApi({ id, short_name } as PartyRefApi)).toEqual({ short: { en: "—" }, status: "name_not_added" });
      }
    }
  });

  it("carries both into a representative's row", () => {
    const row = (value: PartyRefApi) =>
      personRow({
        for_place: { id: "ocd-division/country:in/state:kl/ac:77", name: { en: "Kalamassery" }, number: 77, type: "assembly_constituency" },
        level: "mla",
        role: "mla",
        person: { id: "pap-person:1", name: { en: "A" }, slug: "a" },
        party: { value, verified: true, claim_id: "c", source: "s", source_url: null } as Fact<PartyRefApi>,
        portfolio: null,
        start_on: null,
        term: "2026",
      } as Representative).party;
    expect(row({ id: null, independent: true }).status).toBe("independent");
    expect(row({ id: null, independent: false }).status).toBe("not_on_record");
  });
});

describe("partyText", () => {
  it("writes the party out in a line of text", () => {
    const id = "pap-party:in/a";
    expect(partyText(partyFromApi({ id: null, independent: true }))).toEqual({ en: "IND", ml: "IND" });
    expect(partyText(partyFromApi({ id: null }))).toEqual({ en: "Party not on record", ml: "പാർട്ടി രേഖയിൽ ഇല്ല" });
    expect(partyText(partyFromApi({ id }))).toEqual({ en: "Party name not added yet", ml: "പാർട്ടിയുടെ പേര് ഇതുവരെ ചേർത്തിട്ടില്ല" });
    expect(partyText(partyFromApi(null))).toEqual({ en: "—", ml: "—" });
  });

  it("uses the reader's language, or the other one when a name is missing or empty", () => {
    const text = (short_name: PartyRefApi["short_name"]) => partyText(partyFromApi({ id: "pap-party:in/a", short_name }));
    expect(text({ en: "AB", ml: "എബി" })).toEqual({ en: "AB", ml: "എബി" });
    expect(text({ en: "AB" })).toEqual({ en: "AB", ml: "AB" });
    expect(text({ en: "", ml: "എബി" })).toEqual({ en: "എബി", ml: "എബി" });
  });
});

describe("no special case for any party or front", () => {
  // Not page code: tests, the console's example placeholders, and the Figma sample records.
  const SKIP = /\.test\.tsx?$|\.fixture\.ts$|^src\/components\/admin\/|^src\/data\/(people|places|search)\.ts$/;
  const files = readdirSync("src", { recursive: true, encoding: "utf8" })
    .map((file) => join("src", file).replaceAll("\\", "/"))
    .filter((file) => /\.(tsx?|css|json)$/.test(file) && !SKIP.test(file));
  const withoutComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const names = [...new Set([...listed.map((p) => p.short_name.en), "LDF", "UDF", "NDA"])].map(escape).join("|");
  const named = new RegExp(`(?<![\\w-])(${names})(?![\\w-])|pap-(party|front):in/\\w|--(color-)?party-(${listed.map((p) => p.slug).join("|")}|ldf|nda)\\b`);

  it("names no party in the site's code, styles or strings", () => {
    expect(files).toContain("src/data/parties.ts");
    expect(files.filter((file) => named.test(withoutComments(readFileSync(file, "utf8"))))).toEqual([]);
  });
});
