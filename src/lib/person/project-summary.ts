import type { LangMap } from "@/lib/api/types";
import type { PersonProject } from "./person.types";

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
