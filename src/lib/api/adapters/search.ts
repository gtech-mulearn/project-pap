import { routes } from "@/lib/routes";
import { partyFromApi } from "@/data/parties";
import { liveCopy } from "@/data/live-copy";
import type { PersonRecord, PlaceRecord, SearchRecord, SourceSearchRecord } from "@/data/search";
import { factValue, localize } from "../format";
import { placeSlug } from "../slugs";
import { getPerson, placeIndex, search } from "../services";
import type { SearchHit } from "../types";
import { levelLabel, officeAvatar, personHref, officeRole, placeHref, placeName, localBodyIdOf } from "./common";
import { primaryOffice } from "./offices";

/**
 * 02 Search results from GET /search. People, places and source records are shown; promises, works, parties and
 * elections have no page on the site yet, so they are left out of the list.
 * Search hits carry only a name, so each person hit is read with GET /people/{id} for the office and party the
 * Person row shows (at most PEOPLE_LIMIT people).
 */
export const MIN_QUERY_LENGTH = 2;
const PEOPLE_LIMIT = 12;

export async function loadSearch(query: string): Promise<SearchRecord[]> {
  if (query.trim().length < MIN_QUERY_LENGTH) return [];
  const [hits, index] = await Promise.all([search(query.trim()), placeIndex()]);

  const places: PlaceRecord[] = [];
  for (const h of hits.filter((h) => h.type === "place")) {
    const subtype = h.subtype ?? "";
    let href: string | undefined;
    let caption = liveCopy.placeTypes[subtype] ?? liveCopy.localBody;
    if (subtype === "ward") {
      href = placeHref(h.id, "ward", index.byId);
      const lb = index.byId.get(localBodyIdOf(h.id));
      if (lb) caption = localize(lb.name?.value);
    } else {
      const item = index.byId.get(h.id);
      href = item ? routes.place(placeSlug(item)) : undefined;
      if (item?.type === "local_body") caption = liveCopy.localBodyTypes[item.local_body_type ?? ""] ?? liveCopy.localBody;
    }
    if (!href) continue; // A place the site cannot open (not in the place index) is not listed.
    places.push({
      kind: "place",
      id: h.id,
      href,
      icon: subtype === "local_body" ? "building" : subtype === "lok_sabha_constituency" ? "landmark" : "pin",
      label: liveCopy.placeTypes[subtype] ?? liveCopy.localBody,
      title: subtype === "ward" ? placeName({ name: h.name, number: null }, "ward") : localize(h.name),
      caption,
      keywords: [],
    });
  }

  const personHits = hits.filter((h) => h.type === "person").slice(0, PEOPLE_LIMIT);
  const details = await Promise.all(personHits.map((h) => getPerson(h.id)));
  const people: PersonRecord[] = personHits.map((h: SearchHit, i) => {
    const p = details[i];
    // The same office as the person's page leads with (a seat office; a Minister's MLA seat, never an unknown level)
    const office = p ? primaryOffice(p.offices) : undefined;
    const election = p?.elections[0];
    const officeName = office ? officeRole({ level: office.level, role: office.role, for_place: office.place }) : null;
    // No current office: the latest one is shown as past ("Former MLA"), never as if it were held now
    const role = officeName ? (office!.is_current ? officeName : liveCopy.person.former(officeName)) : liveCopy.person.candidate;
    const where = office ? placeName(office.place, office.place.type) : election ? placeName(election.seat) : null;
    return {
      kind: "person",
      id: h.id,
      href: p && office ? personHref(p, office) : routes.person(h.id),
      initials: office ? officeAvatar(office.role) : "—",
      // Portrait from GET /people/{id} (already read for the office and party); null → initials
      photo: p?.photo ?? null,
      party: partyFromApi(factValue(office?.party ?? election?.party)),
      label: office ? levelLabel(office.level, office.place.id) : liveCopy.person.candidate,
      title: localize(h.name),
      caption: where ? { en: `${role.en}, ${where.en}`, ml: `${role.ml}, ${where.ml}` } : role,
      keywords: [],
    };
  });

  const sources: SourceSearchRecord[] = hits
    .filter((h) => h.type === "source" && h.slug)
    .map((h) => ({
      kind: "source",
      id: h.id,
      href: routes.record(h.slug!),
      icon: "doc",
      label: liveCopy.search.sourceLabel,
      title: localize(h.name),
      caption: liveCopy.source.types[h.subtype ?? ""] ?? { en: h.subtype ?? "", ml: h.subtype ?? "" },
      keywords: [],
    }));

  return [...people, ...places, ...sources];
}
