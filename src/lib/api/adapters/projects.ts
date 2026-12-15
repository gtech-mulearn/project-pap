import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { liveCopy } from "@/data/live-copy";
import type { DotBadgeStatus } from "@/components/ui/StatusBadge";
import { factValue, formatPaise, localize, localizeFact } from "../format";
import { placeSlug } from "../slugs";
import { findPlaceBySlug, getOverview, getPlace, listWorks } from "../services";
import type { WorkStatus } from "../types";
import { byLevel, chainEntry, type ChainEntry } from "./common";

/**
 * 16 Projects (/projects?place=…) from GET /works?place=. Status and money are the API's computed values (docs §18).
 * Rows open the work's official order (its title's source record): the project page (17) is not on the API yet.
 * An empty list with `coverage.works = not_added_yet` says the works are not added, never "nothing was built".
 */
export type LiveProjectRow = { id: string; href: string; title: Localized; caption: Localized; status: DotBadgeStatus; statusLabel: Localized };

export type LiveProjects = {
  name: Localized;
  placeHref: string;
  chain: ChainEntry[];
  title: Localized;
  intro: Localized;
  /** The API's coverage flag for works here ("available" / "not_added_yet"). */
  worksCoverage: string | null;
  /** "All", then one tab per fund group present. Empty when there are no works. */
  tabs: { label: Localized; rows: LiveProjectRow[] }[];
};

const dotOf: Record<WorkStatus, DotBadgeStatus> = {
  completed: "done",
  in_progress: "progress",
  modified: "progress",
  stalled: "stalled",
  dropped: "idle",
  no_record: "idle",
};

export async function loadProjects(slug: string | undefined): Promise<LiveProjects | null> {
  if (!slug) return null;
  const item = await findPlaceBySlug(slug);
  if (!item) return null;
  const [detail, works, overview] = await Promise.all([getPlace(item.id), listWorks(item.id), getOverview(item.id)]);
  if (!detail) return null;
  const name = localizeFact(detail.name);

  // Chain: the place's holders, the place's own holder "You are here" (as on 16, which shows 04's chain).
  const ownLevel = item.type === "lok_sabha_constituency" ? "mp" : item.type === "assembly_constituency" ? "mla" : "local_body_head";
  const own = byLevel(detail.representatives, ownLevel, detail.id);
  const chain = detail.representatives
    .filter((r) => ["mp", "mla", "local_body_head"].includes(r.level))
    .filter((r) => r.level !== "mla" || byLevel(detail.representatives, "mla").length === 1)
    .map((r) => chainEntry(r, own.includes(r)));

  const rows: (LiveProjectRow & { group: string | null; groupName: Localized | null })[] = works.works.map((w) => {
    const fund = w.fund ? localize(w.fund.name) : null;
    const money = w.sanctioned_paise !== null ? { en: `${formatPaise(w.sanctioned_paise, "en")} ${liveCopy.funds.sanctioned.en}`, ml: `${formatPaise(w.sanctioned_paise, "ml")} ${liveCopy.funds.sanctioned.ml}` } : null;
    const parts = [fund, money].filter((p): p is Localized => !!p);
    return {
      id: w.id,
      href: w.title ? routes.record(w.title.source) : routes.place(placeSlug(item)),
      title: factValue(w.title) ? localize(factValue(w.title)) : liveCopy.notAddedYet,
      caption: { en: parts.map((p) => p.en).join(" · "), ml: parts.map((p) => p.ml).join(" · ") },
      status: dotOf[w.status] ?? "idle",
      statusLabel: liveCopy.projects.status[w.status] ?? liveCopy.projects.status.no_record,
      group: w.fund?.group ?? null,
      groupName: fund,
    };
  });

  const groups = new Map<string, Localized>();
  for (const r of rows) if (r.group && r.groupName && !groups.has(r.group)) groups.set(r.group, r.groupName);

  return {
    name,
    placeHref: routes.place(slug),
    chain,
    title: liveCopy.projects.title(name),
    // No rows: say the works are not added (coverage "not_added_yet"), not that nothing was built.
    intro: rows.length > 0 ? liveCopy.projects.intro : liveCopy.projects.empty,
    worksCoverage: overview.coverage.works ?? null,
    tabs:
      rows.length === 0
        ? []
        : [
            { label: liveCopy.projects.all, rows },
            ...[...groups].map(([group, label]) => ({ label, rows: rows.filter((r) => r.group === group) })),
          ],
  };
}
