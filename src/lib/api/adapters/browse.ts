import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import type { GlanceStat, PlaceLink } from "@/data/browse";
import { liveCopy } from "@/data/live-copy";
import { localize, localizeFact } from "../format";
import { placeSlug } from "../slugs";
import { getOverview, getRepresentatives, listChildPlaces, listPeople, placeIndex } from "../services";
import type { ElectionView, Representative } from "../types";
import { assemblyRow, byLevel, countText, electionParam, joinParts, mlaNamesBySeat, mlaPart, ofTerm } from "./common";

/**
 * 03 Browse by place from the API: the same four glance tiles and three row blocks as the Figma frame.
 * Tiles the API has no data for yet (works, funds) show "—" / "Not added yet", never a sample figure.
 * Election filter: a Lok Sabha election reads each seat's MPs of that term (same number of requests) and returns the
 * notice for those rows; an Assembly election leaves the MPs as now (no notice). Either way the seat links pass the
 * choice on to the Lok Sabha page.
 */
export type BrowseData = {
  glance: GlanceStat[];
  lokSabha: PlaceLink[];
  /** "Showing Lok Sabha election 2019 (2019–2024). Not the current representatives." — only when the rows are from it. */
  lokSabhaNotice?: Localized;
  assembly: PlaceLink[];
  corporations: PlaceLink[];
};

const dash: Localized = { en: "—", ml: "—" };

/** The MP part of a Lok Sabha row: "MP: Hibi Eden" now, "MP 2019–2024: Thomas Chazhikadan" for a Lok Sabha term. */
function mpPart(reps: Representative[], view: ElectionView): Localized {
  switch (view.kind) {
    case "lok_sabha": {
      const names = ofTerm(reps, "mp", view.query.term).map((r) => localize(r.person.name));
      return liveCopy.memberOf(
        liveCopy.election.roleInTerm(liveCopy.roles.mp, view.range),
        names.length > 0 ? joinParts(names, ", ") : liveCopy.election.noOfficialRecord,
      );
    }
    default: {
      const mp = byLevel(reps, "mp")[0];
      return liveCopy.memberOf(liveCopy.roles.mp, mp ? localize(mp.person.name) : liveCopy.notAddedYet);
    }
  }
}

export async function loadBrowse(view: ElectionView = { kind: "now" }): Promise<BrowseData> {
  const [index, mlaNames] = await Promise.all([placeIndex(), mlaNamesBySeat({ kind: "now" })]);
  const corporations = index.localBodies.filter((lb) => lb.local_body_type === "mcorp");

  const [mps, mlas, overviews, pcReps, pcSeats, corpReps] = await Promise.all([
    listPeople("mp"),
    listPeople("mla"),
    Promise.all(index.lokSabha.map((p) => getOverview(p.id))),
    // Only a Lok Sabha election changes the MPs; an Assembly one keeps today's.
    Promise.all(
      index.lokSabha.map((p) =>
        view.kind === "lok_sabha"
          ? getRepresentatives(p.id, "mp", view.query.electionType, view.query.tenure)
          : getRepresentatives(p.id),
      ),
    ),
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
    const assemblyCount = pcSeats[i].filter((s) => s.type === "assembly_constituency").length;
    return {
      id: p.id,
      icon: "landmark" as const,
      title: localizeFact(p.name),
      caption: joinParts([mpPart(pcReps[i], view), countText(liveCopy.counts.assembly, assemblyCount)]),
      href: routes.place(placeSlug(p), electionParam(view)),
    };
  });

  return {
    glance,
    lokSabha,
    lokSabhaNotice:
      view.kind === "lok_sabha" ? liveCopy.election.showing(liveCopy.election.name(view.kind, view.year), view.range) : undefined,
    assembly: index.assembly.map((ac) => assemblyRow(ac, mlaPart(mlaNames.get(ac.id) ?? null, { kind: "now" }))),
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
