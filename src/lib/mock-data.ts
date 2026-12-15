import type { MessageKey } from "@/lib/i18n";
import type { DistrictDetail, PlaceSummary, SelectedTerms, Term } from "./mock-data.types";

// shortcut: sample records with a simulated delay; replace with the records API when it exists.
const DELAY_MS = 300;

/** Figma 04a: the terms on offer, newest first in each group. */
export const TERMS: readonly Term[] = [
  { id: "a16", group: "assembly", current: true },
  { id: "a15", group: "assembly", current: false },
  { id: "ls18", group: "lokSabha", current: true },
  { id: "ls17", group: "lokSabha", current: false },
  { id: "c2025", group: "council", current: true },
  { id: "c2020", group: "council", current: false },
];

export const CURRENT_TERMS: SelectedTerms = { assembly: "a16", lokSabha: "ls18", council: "c2025" };

function assembly(
  slug: string,
  nameKey: MessageKey,
  holderName: string | null = null,
  localBodyCount?: number,
): PlaceSummary {
  return { slug, kind: "assembly", nameKey, holderName, localBodyCount };
}

/** Figma 04: Ernakulam's places and figures. Names are placeholders until the records are in. */
const DISTRICTS: Record<string, DistrictDetail> = {
  ernakulam: {
    slug: "ernakulam",
    live: true,
    lokSabha: {
      slug: "ernakulam",
      kind: "lokSabha",
      nameKey: "place.ernakulam.name",
      holderName: "[MP name]",
      assemblyCount: 7,
    },
    assembly: [
      assembly("kalamassery", "place.kalamassery.name", "[MLA name]", 6),
      assembly("paravur", "place.paravur.name"),
      assembly("vypeen", "place.vypeen.name"),
      assembly("kochi", "place.kochi.name"),
      assembly("thripunithura", "place.thrippunithura.name"),
      assembly("ernakulam", "place.ernakulam.name"),
      assembly("thrikkakara", "place.thrikkakara.name"),
    ],
    corporations: [
      { slug: "kochi-corporation", kind: "corporation", nameKey: "place.kochiCorporation.name", holderName: "[Mayor name]" },
    ],
    glance: { mp: 1, mla: 7, works: 184, seats: 7, mlaFundsCr: 40.25, mpFundsCr: 5, planFundCr: 160 },
  },
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One district's places and figures, or null when it has no records yet. */
export async function fetchDistrict(slug: string): Promise<DistrictDetail | null> {
  await wait(DELAY_MS);
  return DISTRICTS[slug] ?? null;
}

/** The districts whose page is built. */
export const LIVE_DISTRICT_SLUGS = Object.keys(DISTRICTS);
