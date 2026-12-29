import { describe, expect, it } from "vitest";
import { CURRENT_TERMS, TERMS } from "@/lib/mock-data";
import type { DistrictGlance, PlaceSummary } from "@/lib/mock-data.types";
import { GLANCE_MISSING, districtPageMeta, placeMeta, placePath, toGlanceValues, v6Href } from ".";

const name = (en: string) => ({ en, ml: en });
const kalamassery: PlaceSummary = {
  slug: "kalamassery",
  kind: "assembly",
  name: name("Kalamassery"),
  holders: { a16: name("V.E Abdul Gafoor"), a15: name("P Rajeeve") },
  localBodyCount: 6,
};
const glance: DistrictGlance = {
  mp: { ls18: 1, ls17: 1 },
  mla: { a16: 7, a15: 6 },
  seats: 7,
  works: 0,
  mlaFundsPaise: "notAdded",
  mpFundsPaise: 50_000_000_000,
  planFundPaise: "error",
};

describe("toGlanceValues", () => {
  it("counts the representatives of the chosen terms", () => {
    expect(toGlanceValues(glance, "Ernakulam", "en", CURRENT_TERMS).reps).toBe("8");
    expect(toGlanceValues(glance, "Ernakulam", "en", { ...CURRENT_TERMS, assembly: "a15" }).mla).toBe("6");
  });

  it("keeps zero, not added and failed apart, and never totals a missing part", () => {
    const values = toGlanceValues(glance, "Ernakulam", "en", CURRENT_TERMS);
    expect([values.works, values.worksNote]).toEqual(["0", ""]);
    expect([values.funds, values.fundsNote]).toEqual([GLANCE_MISSING, "Not added yet"]);
    expect(values.mpFunds).toBe("₹50");
    expect([values.plan, values.planNote]).toEqual([GLANCE_MISSING, "Could not load"]);
  });

  it("labels an MP fund's figure as allocated so far this term, with its date, in both languages", () => {
    const dated = { ...glance, mpFundsPaise: 16_545_431_200, mpFundsAsOf: "2026-12-12" };
    expect(toGlanceValues(dated, "Ernakulam", "en", CURRENT_TERMS).mpFundsNote).toBe(
      "Allocated so far this term: ₹16.55 Cr, as of 12 Dec 2026",
    );
    expect(toGlanceValues(dated, "Ernakulam", "ml", CURRENT_TERMS).mpFundsNote).toMatch(/^ഈ കാലാവധിയിൽ ഇതുവരെ അനുവദിച്ചത്: ₹16.55 കോടി, 12 .+ 2026 വരെ$/);
    expect(toGlanceValues(glance, "Ernakulam", "en", CURRENT_TERMS).mpFundsNote).toBe("");
    expect(toGlanceValues({ ...dated, mpFundsPaise: "error" }, "Ernakulam", "en", CURRENT_TERMS).mpFundsNote).toBe("");
  });
});

describe("placeMeta", () => {
  it("writes the chosen term's member, and leaves out a term with no one recorded", () => {
    expect(placeMeta(kalamassery, "en", "a16")).toBe("MLA: V.E Abdul Gafoor · 6 local bodies");
    expect(placeMeta(kalamassery, "en", "a15")).toBe("MLA: P Rajeeve · 6 local bodies");
    expect(placeMeta({ ...kalamassery, holders: {}, localBodyCount: undefined }, "en", "a16")).toBe("Assembly constituency");
  });
});

describe("placePath", () => {
  it("links each place to its page by API slug", () => {
    expect(placePath({ kind: "lokSabha", slug: "ernakulam" })).toBe("/place/ernakulam-lok-sabha");
    expect(placePath({ kind: "assembly", slug: "kalamassery" })).toBe("/place/kalamassery");
    expect(placePath({ kind: "corporation", slug: "kochi-corporation" })).toBe("/place/kochi-corporation");
  });
});

describe("v6Href", () => {
  it("maps place and ward links to the v6 pages and keeps the rest", () => {
    expect(v6Href("en", "/places/kalamassery")).toBe("/place/kalamassery");
    expect(v6Href("ml", "/wards/eloor-municipality-ward-3")).toBe("/ml/ward/eloor-municipality-ward-3");
    expect(v6Href("ml", "/candidate/pap-person:01")).toBe("/ml/candidate/pap-person:01");
    expect(v6Href("ml", "/mla/v-e-abdul-gafoor")).toBe("/ml/mla/v-e-abdul-gafoor");
    expect(v6Href("en", "/mp/hibi-eden")).toBe("/mp/hibi-eden");
    expect(v6Href("ml", "/chairperson/jamal-manakkadan")).toBe("/ml/chairperson/jamal-manakkadan");
    expect(v6Href("ml", "/councillor/ansar-thoreth")).toBe("/ml/councillor/ansar-thoreth");
    expect(v6Href("en", "/places/kochi-corporation/funds")).toBe("/places/kochi-corporation/funds");
    expect(v6Href("en", "#wards")).toBe("#wards");
  });

  it("keeps a Malayalam reader in Malayalam on the record pages with a v6 twin (#65)", () => {
    expect(v6Href("ml", "/projects/pap-work%3Akl%2Fmplads%2Fws-mp353-2024-2025-145306")).toBe(
      "/ml/projects/pap-work%3Akl%2Fmplads%2Fws-mp353-2024-2025-145306",
    );
    expect(v6Href("ml", "/source/016620ba80ab")).toBe("/ml/source/016620ba80ab");
    expect(v6Href("ml", "/places/kochi-corporation/funds?year=2024-25")).toBe("/ml/places/kochi-corporation/funds?year=2024-25");
    expect(v6Href("ml", "/party/con-s")).toBe("/ml/party/con-s");
    expect(v6Href("ml", "/browse?category=topics&topic=roads")).toBe("/ml/browse?category=topics&topic=roads");
    // The Figma sample pages have no /ml twin.
    expect(v6Href("ml", "/projects/drinking-water-pipeline-phase-1")).toBe("/projects/drinking-water-pipeline-phase-1");
    expect(v6Href("ml", "/source/kwa-alv-wo-2026-88")).toBe("/source/kwa-alv-wo-2026-88");
  });
});

describe("terms", () => {
  it("starts on the current term of every group", () => {
    for (const id of Object.values(CURRENT_TERMS)) {
      expect(TERMS.find((term) => term.id === id)?.current).toBe(true);
    }
  });
});

describe("districtPageMeta", () => {
  it("names the live pilot as the Lok Sabha constituency, never a district (#39)", () => {
    expect(districtPageMeta("en", "ernakulam", true)).toEqual({
      title: "Ernakulam Lok Sabha constituency (pilot area) · Kerala civic records",
      description: "Ernakulam Lok Sabha constituency (pilot area) · Chinese fishing nets, Fort Kochi",
    });
    expect(districtPageMeta("ml", "ernakulam", true).title).toBe("എറണാകുളം ലോക്സഭാ മണ്ഡലം (പൈലറ്റ് മേഖല) · കേരള പൊതുരേഖകൾ");
  });

  it("keeps a district that is not live yet as just its name", () => {
    expect(districtPageMeta("en", "kollam", false)).toEqual({ title: "Kollam · Kerala civic records", description: "Cashew by Ashtamudi lake" });
  });
});
