import { awaitsCheck, factValue } from "@/lib/api/format";
import { listWorks } from "@/lib/api/services";
import type { Work } from "@/lib/api/types";
import { findOffice } from "./person";
import type { PersonProject } from "./person.types";

/** An API work row in the shape the Projects tab draws. */
export function toPersonProject(work: Work): PersonProject {
  return {
    id: work.id,
    title: factValue(work.title),
    status: work.status,
    fund: work.fund ? { group: work.fund.group, name: work.fund.name } : null,
    sanctionedPaise: work.sanctioned_paise,
    titleAwaiting: awaitsCheck(work.title),
  };
}

/**
 * The works in a sitting MLA's or MP's seat, from every fund (MLA fund, MP fund, State budget, CSR), as Figma 13c lists
 * them; the MP's tab (14c) shows only the MP fund's.
 */
export async function loadPersonProjects(slug: string): Promise<PersonProject[]> {
  const office = await findOffice(slug);
  if (!office) return [];
  const { works } = await listWorks(office.place.id);
  return works.map(toPersonProject);
}
