import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { electionQuery, termRange, withElection, type ElectionOption, type GlanceStat, type PlaceLink } from "@/data/browse";
import { liveCopy } from "@/data/live-copy";
import { localize, localizeFact } from "../format";
import { placeSlug } from "../slugs";
import { getOverview, getRepresentatives, listChildPlaces, listPeople, placeIndex } from "../services";
import { byLevel, countText, joinParts } from "./common";
import type { Representative } from "../types";
import { assemblyRow, mlaNamesBySeat } from "./places";

/**
 * 03 Browse by place from the API: the same four glance tiles and three row blocks as the Figma frame.
 * Tiles the API has no data for yet (works, funds) show "—" / "Not added yet", never a sample figure.
 * Election filter (`?election=`): a Lok Sabha option reads each seat's MPs of that term (same number of requests);
 * an Assembly option leaves the MPs as now. Either way the seat links pass the choice on to the Lok Sabha page.
 */
export type BrowseData = {
  glance: GlanceStat[];
  lokSabha: PlaceLink[];
  assembly: PlaceLink[];
  corporations: PlaceLink[];
};

const dash: Localized = { en: "—", ml: "—" };

/** MP rows of a Lok Sabha seat for the chosen term: `term` equal to the election year, in the API's order. */
function mpsOfTerm(reps: Representative[], term: string) {
  return reps.filter((r) => r.level === "mp" && r.term === term);
}

export async function loadBrowse(election: ElectionOption | null = null): Promise<BrowseData> {
  // Only a Lok Sabha election changes the MPs; an Assembly one keeps today's.
  const lsQuery = election?.type === "pc_general" ? electionQuery(election) : null;
  const [index, mlaNames] = await Promise.all([placeIndex(), mlaNamesBySeat()]);
  const corporations = index.localBodies.filter((lb) => lb.local_body_type === "mcorp");

  const [mps, mlas, overviews, pcReps, pcSeats, corpReps] = await Promise.all([
    listPeople("mp"),
    listPeople("mla"),
    Promise.all(index.lokSabha.map((p) => getOverview(p.id))),
    Promise.all(
      index.lokSabha.map((p) =>
        lsQuery ? getRepresentatives(p.id, "mp", lsQuery.electionType, lsQuery.tenure) : getRepresentatives(p.id),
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
    let mpPart: Localized;
    if (lsQuery && election) {
      // "MP 2019–2024: Thomas Chazhikadan". More than one row for the term (e.g. a by-election): each, in API order.
      const names = mpsOfTerm(pcReps[i], lsQuery.term).map((r) => localize(r.person.name));
      mpPart = liveCopy.memberOf(
        liveCopy.election.roleInTerm(liveCopy.roles.mp, termRange(election.year)),
        names.length > 0
          ? { en: names.map((n) => n.en).join(", "), ml: names.map((n) => n.ml).join(", ") }
          : liveCopy.election.noOfficialRecord,
      );
    } else {
      const mp = byLevel(pcReps[i], "mp")[0];
      mpPart = liveCopy.memberOf(liveCopy.roles.mp, mp ? localize(mp.person.name) : liveCopy.notAddedYet);
    }
    return {
      id: p.id,
      icon: "landmark" as const,
      title: localizeFact(p.name),
      caption: joinParts([mpPart, countText(liveCopy.counts.assembly, assemblyCount)]),
      href: withElection(routes.place(placeSlug(p)), election),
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
