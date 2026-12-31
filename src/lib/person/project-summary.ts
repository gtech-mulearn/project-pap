import type { LangMap } from "@/lib/api/types";
import type { Work } from "@/lib/api/types";
import { MP_FUND } from "./fund-summary";
import type { PersonProject } from "./person.types";

/** The fund group whose works are an office's own. */
export const OFFICE_FUND: Partial<Record<string, string>> = { mla: "mla_fund", mp: MP_FUND };

/**
 * The works that are this office holder's (#47): those the API says they proposed, and, when it names no proposer,
 * those their office's fund paid for. A work that only lies in their seat is not theirs: an MLA's seat holds the MP's.
 * An MP's are MP fund works only, as their tab lists (Figma 14c).
 */
export function ownWorks(works: Work[], level: string, personId: string): Work[] {
  return works.filter((work) => {
    const fromOwnFund = !!work.fund?.group && work.fund.group === OFFICE_FUND[level];
    if (!work.proposed_by) return fromOwnFund;
    return work.proposed_by.id === personId && (level !== "mp" || fromOwnFund);
  });
}

/** The fund groups present, in first-seen order, each with its name and project count (the fund chips). */
export function fundGroups(projects: PersonProject[]): { group: string; name: LangMap; count: number }[] {
  const groups = new Map<string, { group: string; name: LangMap; count: number }>();
  for (const { fund } of projects) {
    if (!fund?.group) continue;
    const entry = groups.get(fund.group) ?? { group: fund.group, name: fund.name, count: 0 };
    entry.count += 1;
    groups.set(fund.group, entry);
  }
  return [...groups.values()];
}
