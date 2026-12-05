import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { GlanceStat, PlaceLink } from "@/data/browse";
import { liveCopy } from "@/data/live-copy";
import { localize, localizeFact } from "../format";
import { placeSlug } from "../slugs";
import { getOverview, getRepresentatives, listChildPlaces, listPeople, placeIndex } from "../services";
import { byLevel, countText, joinParts } from "./common";
import { assemblyRow, mlaNamesBySeat } from "./places";

/**
 * 03 Browse by place from the API: the same four glance tiles and three row blocks as the Figma frame.
 * Tiles the API has no data for yet (works, funds) show "—" / "Not added yet", never a sample figure.
 */
export type BrowseData = {
  glance: GlanceStat[];
  lokSabha: PlaceLink[];
  assembly: PlaceLink[];
  corporations: PlaceLink[];
};

const dash: Localized = { en: "—", ml: "—" };

export async function loadBrowse(): Promise<BrowseData> {
  const [index, mlaNames] = await Promise.all([placeIndex(), mlaNamesBySeat()]);
  const corporations = index.localBodies.filter((lb) => lb.local_body_type === "mcorp");

  const [mps, mlas, overviews, pcReps, pcSeats, corpReps] = await Promise.all([
    listPeople("mp"),
    listPeople("mla"),
    Promise.all(index.lokSabha.map((p) => getOverview(p.id))),
    Promise.all(index.lokSabha.map((p) => getRepresentatives(p.id))),
    Promise.all(index.lokSabha.map((p) => listChildPlaces(p.id))),
    Promise.all(corporations.map((c) => getRepresentatives(c.id))),
  ]);

  // Everyone currently in office as MP or MLA, across every seat the API holds (not one Lok Sabha seat).
  const mpCount = mps.filter((p) => p.is_current).length;
  const mlaCount = mlas.filter((p) => p.is_current).length;
  // Works: summed over the Lok Sabha seats (their assembly seats do not overlap); "added" if any seat has them.
  const worksTotal = overviews.reduce(
    (sum, o) => sum + Object.values(o.works_by_status).reduce((n, v) => n + (v ?? 0), 0),
    0,
  );
  const worksAdded = overviews.some((o) => o.coverage.works === "available");
  const fundsAdded = overviews.some((o) => o.coverage.funds === "available");

  const glance: GlanceStat[] = [
    {
      id: "representatives",
      icon: "user",
      // Soft hyphen: at phone widths (116 px label) "REPRESENTATIVES" does not fit and would break as "…TIVE / S"
      label: { en: "Represen\u00ADtatives", ml: "പ്രതിനിധികൾ" },
      value: { en: String(mpCount + mlaCount), ml: String(mpCount + mlaCount) },
      caption: liveCopy.glance.representativesCaption(mpCount, mlaCount),
    },
    {
      id: "projects",
      icon: "works",
      label: { en: "Projects", ml: "പദ്ധതികൾ" },
      value: worksAdded ? { en: String(worksTotal), ml: String(worksTotal) } : dash,
      caption: worksAdded ? { en: "MLA and MP works", ml: "എം.എൽ.എ, എം.പി പ്രവൃത്തികൾ" } : liveCopy.notAddedYet,
    },
    {
      id: "mla-mp-funds",
      icon: "rupee",
      label: { en: "MLA and MP funds", ml: "എം.എൽ.എ, എം.പി ഫണ്ട്" },
      // The overview reports only whether funds are loaded; totals are read on each seat's page.
      value: dash,
      caption: fundsAdded ? { en: "See each seat", ml: "ഓരോ മണ്ഡലത്തിലും കാണുക" } : liveCopy.notAddedYet,
    },
    {
      id: "plan-fund",
      icon: "rupee",
      label: { en: "Plan fund", ml: "പദ്ധതി ഫണ്ട്" },
      value: dash,
      caption: liveCopy.notAddedYet,
    },
  ];

  const lokSabha = index.lokSabha.map((p, i) => {
    const mp = byLevel(pcReps[i], "mp")[0];
    const assemblyCount = pcSeats[i].filter((s) => s.type === "assembly_constituency").length;
    return {
      id: p.id,
      icon: "landmark" as const,
      title: localizeFact(p.name),
      caption: joinParts([
        liveCopy.memberOf(liveCopy.roles.mp, mp ? localize(mp.person.name) : liveCopy.notAddedYet),
        countText(liveCopy.counts.assembly, assemblyCount),
      ]),
      href: routes.place(placeSlug(p)),
    };
  });

  return {
    glance,
    lokSabha,
    assembly: index.assembly.map((ac) => assemblyRow(ac, mlaNames.get(ac.id) ?? null)),
    corporations: corporations.map((c, i) => {
      const head = byLevel(corpReps[i], "local_body_head", c.id)[0];
      return {
        id: c.id,
        icon: "building" as const,
        title: localizeFact(c.name),
        caption: head
          ? liveCopy.memberOf(liveCopy.roles.mayor, localize(head.person.name))
          : joinParts([countText(liveCopy.counts.wards, c.ward_count), liveCopy.memberOf(liveCopy.roles.mayor, liveCopy.notAddedYet)]),
        href: routes.place(placeSlug(c)),
      };
    }),
  };
}
