import type { Localized } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { partyFromApi, partyStyle, type PartyRef } from "@/data/parties";
import { committeeLabel, liveCopy, roleLabel } from "@/data/live-copy";
import type { TileIconName } from "@/components/ui/TileIcon";
import { awaitsCheck, factValue, formatCount, localize, officeTermRange } from "../format";
import { getPerson, getPlace, getRepresentatives, getSourceRecord, placeIndex } from "../services";
import type { Level, Office, PersonDetail } from "../types";
import { isExecutiveLevel, isSeatOffice, officesInOrder, primaryOffice, SEAT_LEVELS } from "./offices";
import {
  byLevel,
  chainEntry,
  levelLabel,
  localBodyIdOf,
  officeAvatar,
  officeRole,
  placeHref,
  placeName,
  type ChainEntry,
} from "./common";

/** View data of a person read from the API (/candidate/pap-person:…), rendered by LivePersonView. */
export type LivePerson = {
  id: string;
  /** The person page (v6 overview) is found by it. */
  slug: string;
  initials: string;
  /** Portrait URL from GET /people/{id}, or null (initials show). */
  photo: string | null;
  party: PartyRef;
  name: Localized;
  /** The name awaits a check (the "?" mark). */
  nameAwaiting?: boolean;
  eyebrow: Localized;
  role: Localized;
  term: Localized;
  /** The term's start date awaits a check (the "?" mark after the line under the name). */
  termAwaiting?: boolean;
  chain: ChainEntry[];
  parents: { name: Localized; href: string }[];
  /** `awaiting`: a value of the row (party, portfolio, start date; votes) awaits a check (the "?" mark). */
  offices: { id: string; icon: TileIconName; label: Localized; title: Localized; caption: Localized; href?: string; awaiting?: boolean }[];
  elections: { id: string; label: Localized; title: Localized; caption: Localized; href?: string; awaiting?: boolean }[];
  /** Profile caption: declaration added or not, from v1.2 `declaration` / `affidavits`. */
  declaration: Localized;
  /** The latest affidavit's ID (v1.2 `declaration.id`), or null until one is loaded. */
  declarationId: string | null;
  /** Source record of the name (go:20). */
  nameSource?: string;
};

const levelIcons: Record<Level, TileIconName> = { mp: "landmark", mla: "pin", local_body_head: "building", ward_member: "pin" };

/** Kerala's id in the API; the API has no Malayalam name for the state yet. */
const KERALA_ID = "ocd-division/country:in/state:kl";

/** Name of an office's place; Kerala gets its Malayalam name from the site copy. */
function officePlaceName(o: Office): Localized {
  const name = placeName(o.place, o.place.type);
  return o.place.id === KERALA_ID && !o.place.name?.ml ? { en: name.en, ml: liveCopy.places.kerala.ml } : name;
}

/** One row of the Offices block. Executive offices: "Chief Minister, Kerala", caption = portfolio · term · party. */
function officeRow(o: Office, i: number, index: Awaited<ReturnType<typeof placeIndex>>, executivePortfolios: Set<string>) {
  const seat = isSeatOffice(o) ? o : null;
  const r = seat ? officeRole({ level: seat.level, role: o.role, for_place: o.place }) : roleLabel(o.role);
  // A standing committee post (v1.2 `committee`): "Chairperson, Works standing committee".
  const at = o.committee ? committeeLabel(o.committee) : officePlaceName(o);
  const pf = factValue(o.portfolio);
  const partyShort = o.party ? partyStyle(partyFromApi(o.party.value)).short : null;
  const range = officeTermRange(o.term, factValue(o.start_on), o.end_on); // "2024–2029"
  const executive = !seat;
  // A seat office repeats its holder's ministry (the API puts it on both); shown once, on the executive office.
  const showPortfolio = pf && (executive || !executivePortfolios.has(localize(pf).en));
  const caption = [
    ...(seat ? [levelLabel(seat.level, o.place.id)] : []),
    ...(showPortfolio ? [localize(pf)] : []),
    ...(range ? [liveCopy.term(range)] : []),
    ...(partyShort ? [{ en: partyShort, ml: partyShort }] : []),
  ];
  return {
    id: `${o.place.id}#${o.role}#${i}`,
    icon: seat ? levelIcons[seat.level] : ("landmark" as const),
    label: o.is_current ? liveCopy.person.current : liveCopy.person.past,
    title: { en: `${r.en}, ${at.en}`, ml: `${r.ml}, ${at.ml}` },
    caption: { en: caption.map((c) => c.en).join(" · "), ml: caption.map((c) => c.ml).join(" · ") },
    // The state has no place page: its office opens Home (the Kerala map), as the "Kerala" crumb does.
    href: seat ? placeHref(o.place.id, o.place.type, index.byId) : routes.home,
    awaiting: [o.party, showPortfolio ? o.portfolio : null, range ? o.start_on : null].some((f) => awaitsCheck(f)),
  };
}

export function personName(p: PersonDetail): Localized {
  return localize({ en: factValue(p.name.en) ?? undefined, ml: factValue(p.name.ml) ?? undefined });
}

export async function loadPerson(personId: string): Promise<LivePerson | null> {
  const person = await getPerson(personId);
  if (!person) return null;
  const nameSourceId = person.name.en?.source ?? person.name.ml?.source;
  // A link-only source has no page (GET /records answers 404), so the name links to it only when it is published.
  const [index, nameSource] = await Promise.all([placeIndex(), nameSourceId ? getSourceRecord(nameSourceId) : null]);
  const office = primaryOffice(person.offices);
  const name = personName(person);

  // Chain: the people in office for the person's place (MP → … → this person), this person "You are here".
  // As on the place pages, an MLA pill only when there is exactly one MLA.
  let chain: ChainEntry[] = [];
  const parents: LivePerson["parents"] = [];
  if (office) {
    const reps = await getRepresentatives(office.place.id);
    const mlas = byLevel(reps, "mla");
    chain = reps
      .filter((r) => r.level !== "mla" || mlas.length === 1)
      .filter((r) => SEAT_LEVELS.indexOf(r.level) <= SEAT_LEVELS.indexOf(office.level))
      .map((r) => chainEntry(r, r.person.id === person.id));

    // Breadcrumb: assembly seat (if one), local body, ward — the places above and at this office.
    // Only the breadcrumb needs the place: when its detail fails, the profile still opens with a shorter trail.
    const place = await getPlace(office.place.id).catch(() => null);
    const seats = place?.assembly_seats ?? [];
    if (office.level !== "mp" && office.level !== "mla" && seats.length === 1) {
      const href = placeHref(seats[0].id, "assembly_constituency", index.byId);
      if (href) parents.push({ name: placeName(seats[0]), href });
    }
    if (office.place.type === "ward") {
      const lb = index.byId.get(localBodyIdOf(office.place.id));
      const href = lb && placeHref(lb.id, "local_body", index.byId);
      if (lb && href) parents.push({ name: placeName({ name: lb.name?.value ?? null, number: null }), href });
    }
    const here = placeHref(office.place.id, office.place.type, index.byId);
    if (here) parents.push({ name: placeName(office.place, office.place.type), href: here });
  }

  const party = partyFromApi(factValue(office?.party ?? person.elections[0]?.party));
  const officeName = office ? officeRole({ level: office.level, role: office.role, for_place: office.place }) : null;
  // No current office: the latest one is shown as past ("Former MLA"), never as if it were held now
  const role = officeName ? (office!.is_current ? officeName : liveCopy.person.former(officeName)) : liveCopy.person.candidate;
  const where = office ? placeName(office.place, office.place.type) : null;
  // A past office's portfolio is not shown in the header (it would read as current)
  const portfolio = office?.is_current ? factValue(office.portfolio) : null;
  const termText = office ? officeTermRange(office.term, factValue(office.start_on), office.end_on) : null;
  const executivePortfolios = new Set(
    person.offices.filter((o) => isExecutiveLevel(o.level) && o.portfolio?.value).map((o) => localize(factValue(o.portfolio)).en),
  );

  return {
    id: person.id,
    slug: person.slug,
    initials: office ? officeAvatar(office.role) : "—",
    photo: person.photo ?? null,
    party,
    name,
    nameAwaiting: Object.values(person.name).some((f) => awaitsCheck(f)),
    eyebrow: where ? { en: `${role.en} · ${where.en}`, ml: `${role.ml} · ${where.ml}` } : role,
    role: portfolio ? localize(portfolio) : where ? { en: `${role.en}, ${where.en}`, ml: `${role.ml}, ${where.ml}` } : liveCopy.person.notInOffice,
    term: termText ? liveCopy.term(termText) : liveCopy.person.notInOffice,
    termAwaiting: !!termText && awaitsCheck(office?.start_on),
    chain,
    parents,
    offices: officesInOrder(person.offices).map((o, i) => officeRow(o, i, index, executivePortfolios)),
    elections: [...person.elections]
      .sort((a, b) => b.election.year - a.election.year)
      .map((e) => {
        const votes = factValue(e.votes);
        const seatType = e.seat.type === "pc" ? "lok_sabha_constituency" : e.seat.type === "ac" ? "assembly_constituency" : (e.seat.type ?? "");
        const partyShort = e.party ? partyStyle(partyFromApi(e.party.value)).short : null;
        const parts: Localized[] = [placeName(e.seat)];
        if (votes !== null) parts.push(liveCopy.person.votes(formatCount(votes), e.vote_share_pct));
        if (partyShort) parts.push({ en: partyShort, ml: partyShort });
        return {
          id: e.contest_id,
          label: e.declared_winner ? liveCopy.person.won : e.position ? liveCopy.person.position(e.position) : liveCopy.person.candidate,
          title: localize(e.election.name),
          caption: { en: parts.map((p) => p.en).join(" · "), ml: parts.map((p) => p.ml).join(" · ") },
          // The vote count's source record (Form 20 / ECI report); else the seat's page.
          href: e.votes ? routes.record(e.votes.source) : placeHref(e.seat.id, seatType, index.byId),
          awaiting: awaitsCheck(e.votes) || awaitsCheck(e.party),
        };
      }),
    declaration:
      person.affidavits.length > 0 || person.declaration
        ? liveCopy.person.declarationsAdded(Math.max(person.affidavits.length, 1))
        : liveCopy.person.declarationNotAdded,
    declarationId: person.declaration?.id ?? person.affidavits[0]?.id ?? null,
    nameSource: nameSource ? nameSourceId : undefined,
  };
}
