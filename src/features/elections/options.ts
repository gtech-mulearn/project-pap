import type { Lang, Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { ELECTIONS, ELECTION_NOW, type Election } from "@/lib/elections";
import { electionKind } from "@/lib/api/elections";
import { electionFilterCopy } from "@/data/browse";
import { liveCopy } from "@/data/live-copy";
import type { ElectionFilterOptions } from "./types";

/** "Assembly election 2026": the API sends no end date for a House, so no term is shown. */
function electionLabel(election: Election): Localized {
  return liveCopy.election.name(electionKind(election), election.year);
}

/** The 03 filter's options: "Now" (plain /browse), then each election (`/browse?election=…`). */
export function electionFilterOptions(lang: Lang): ElectionFilterOptions {
  return [
    { key: ELECTION_NOW, label: electionFilterCopy.now[lang], href: routes.browse() },
    ...ELECTIONS.map((e) => ({ key: e.key, label: electionLabel(e)[lang], href: routes.browse({ election: e.key }) })),
  ];
}
