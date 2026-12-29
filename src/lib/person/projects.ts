import { awaitsCheck, factValue } from "@/lib/api/format";
import { listWorks } from "@/lib/api/services";
import type { Work } from "@/lib/api/types";
import { findOffice } from "./person";
import { ownWorks } from "./project-summary";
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
 * A sitting MLA's or MP's own works in their seat (`ownWorks`). The seat's other works are on its page (#47).
 */
export async function loadPersonProjects(slug: string): Promise<PersonProject[]> {
  const office = await findOffice(slug);
  if (!office) return [];
  const { works } = await listWorks(office.place.id);
  return ownWorks(works, office.level, office.person.id).map(toPersonProject);
}
