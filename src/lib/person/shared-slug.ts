import { localBodyIdOf, officeRole, personHref, placeName } from "@/lib/api/adapters/common";
import { localize, localizeFact } from "@/lib/api/format";
import { listPeople, placeIndex } from "@/lib/api/services";
import type { Level, PersonListItem } from "@/lib/api/types";
import type { Localized } from "@/lib/i18n";

/** One person behind a shared slug, for the "Which person?" page: who, which office where, and their own page. */
export type SharedSlugPerson = {
  id: string;
  name: Localized;
  /** "Member, Ward 5 · Cheranalloor Grama Panchayat" */
  office: Localized;
  /** Their page by API ID, so it never opens the shared slug again. */
  href: string;
};

const LEVELS: Level[] = ["mp", "mla", "local_body_head", "ward_member"];

/**
 * Everyone in office whose slug is `slug`, when two or more people share it (the API repeats common ward member names);
 * null when the slug is one person's or nobody's. One entry per person, in the order the lists give them.
 * `bodyName` names a ward's local body, as a ward alone ("Ward 5") does not say where.
 */
export function sharedSlugPeople(
  rows: PersonListItem[],
  slug: string,
  bodyName: (localBodyId: string) => Localized | undefined = () => undefined,
): SharedSlugPerson[] | null {
  const people = new Map<string, SharedSlugPerson>();
  for (const row of rows) {
    if (row.person.slug !== slug || people.has(row.person.id)) continue;
    // Rows come from GET /people?level= for the four seat levels only.
    const role = officeRole({ level: row.level as Level, role: row.role, for_place: row.place });
    const where = placeName(row.place, row.place.type);
    const body = row.level === "ward_member" ? bodyName(localBodyIdOf(row.place.id)) : undefined;
    people.set(row.person.id, {
      id: row.person.id,
      name: localize(row.person.name),
      office: {
        en: `${role.en}, ${where.en}${body ? ` · ${body.en}` : ""}`,
        ml: `${role.ml}, ${where.ml}${body ? ` · ${body.ml}` : ""}`,
      },
      href: personHref(row.person, row, new Set([slug])),
    });
  }
  return people.size > 1 ? [...people.values()] : null;
}

/** The people sharing `slug`, from the same cached GET /people lists the person pages read; null when it is not shared. */
export async function loadSharedSlugPeople(slug: string): Promise<SharedSlugPerson[] | null> {
  const [lists, index] = await Promise.all([Promise.all(LEVELS.map((level) => listPeople(level))), placeIndex()]);
  return sharedSlugPeople(lists.flat(), slug, (id) => {
    const body = index.byId.get(id);
    return body?.name ? localizeFact(body.name) : undefined;
  });
}
