import { awaitsCheck, factValue } from "@/lib/api/format";
import type { Work } from "@/lib/api/types";
import { findOffice, loadOwnWorks } from "./person";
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

/** A sitting MLA's or MP's own works (`loadOwnWorks`). The other works in their seat are on its page (#47). */
export async function loadPersonProjects(slug: string): Promise<PersonProject[]> {
  const office = await findOffice(slug);
  return office ? (await loadOwnWorks(office)).map(toPersonProject) : [];
}
