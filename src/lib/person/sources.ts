import { getPerson, getSourceRecord } from "@/lib/api/services";
import type { SourceRecordApi } from "@/lib/api/types";
import { findOffice, sourceIds } from "./person";
import type { PersonSource } from "./person.types";

/** An API source record in the shape the Sources tab draws. */
export function toPersonSource(record: SourceRecordApi): PersonSource {
  return {
    id: record.hash12,
    type: record.type,
    title: record.title,
    issuedBy: record.issued_by,
    officialReference: record.official_reference,
  };
}

/** The official records cited by a sitting MLA's or MP's facts, in the order the facts cite them. Records that 404 are left out. */
export async function loadPersonSources(slug: string): Promise<PersonSource[]> {
  const office = await findOffice(slug);
  if (!office) return [];
  const person = await getPerson(office.person.id);
  if (person?.sources) {
    return person.sources.map((card) => ({
      id: card.id,
      type: card.type,
      title: card.title,
      issuedBy: card.issued_by,
      officialReference: card.official_reference,
    }));
  }
  const found = await Promise.all(sourceIds(person).map((id) => getSourceRecord(id)));
  return found.flatMap((item) => (item ? [toPersonSource(item.record)] : []));
}
