import type { Localized } from "@/lib/i18n";
import type { PartyRef } from "@/data/parties";
import type { TileIconName } from "@/data/icons.types";

/** View data of the place and ward pages (filled from the API by lib/api/adapters/places.ts) and their shared copy. */

type ChainEntry = {
  avatar: string;
  /** Portrait URL (API person.photo); without one the pill keeps the avatar text. */
  photo?: string | null;
  party?: PartyRef;
  label: Localized;
  name: Localized;
  href?: string;
  current?: boolean;
};

type Person = {
  href: string;
  initials: string;
  /** Portrait URL (API person.photo); without one the row keeps the initials. */
  photo?: string | null;
  party: PartyRef;
  /** The party awaits a check: the "?" mark follows the party tag. */
  partyAwaiting?: boolean;
  label: Localized;
  name: Localized;
  role: Localized;
  /** When they took office and the record that says so (ward page, #130); `text` null: no date yet. */
  start?: { text: Localized | null; awaiting: boolean; source: string | null };
};

/** `awaiting`: the name awaits a check (the "?" mark). */
export type LinkRowData = { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string; awaiting?: boolean };

/** The one district a place lies in. */
export type PlaceDistrict = { name: Localized; slug?: string };

/** Fields shared by the 04 template's screens: assembly constituency and Lok Sabha constituency. */
type PlaceBase = {
  /** The API ID. */
  id: string;
  slug: string;
  name: Localized;
  /** The name awaits a check (the "?" mark beside the title). */
  nameAwaiting?: boolean;
  /** null for a seat that spans several districts (#246). */
  district: PlaceDistrict | null;
  hero: { eyebrow: Localized; summary: Localized; facts: Localized[] };
  chain: ChainEntry[];
  peopleTitle: Localized;
  people: Person[];
  localBodiesTitle: Localized;
  localBodies: LinkRowData[];
  /** A Lok Sabha seat: opens the MP's Projects tab (missing with no MP). An assembly seat: the list of its works (#47). */
  projects?: { icon: TileIconName; title: Localized; caption: Localized; href: string };
  /** Opens the list of the seat's election results (#115). */
  results: { id: string; icon: TileIconName; title: Localized; caption: Localized; href: string };
};

/** A local body screen: 05 Municipality, 06 Corporation and 23 Grama panchayat share this shape and view. */
export type LocalBodyPlace = {
  /** The API ID. */
  id: string;
  slug: string;
  name: Localized;
  /** The name awaits a check (the "?" mark beside the title). */
  nameAwaiting?: boolean;
  /** The API has no Malayalam name, so `name.ml` is the English one: the Malayalam page says so. */
  nameMlMissing?: boolean;
  district: PlaceDistrict | null;
  header: { eyebrow: Localized; summary: Localized };
  chain: ChainEntry[];
  /** Breadcrumb item between the district and this page (05: the assembly constituency, go:04). 06 has none. */
  parent?: { name: Localized; href: string };
  peopleTitle: Localized;
  people: Person[];
  /** Caption under the person row. */
  peopleNote: Localized;
  /** "Wards" block (05). 06 has none. */
  wards?: { title: Localized; rows: LinkRowData[] };
  funds: {
    title: Localized;
    /** Head link (05 "Funds and debt ›", go:19). 06 has none. */
    link?: { label: Localized; href: string };
    rows: { id: string; label: Localized; value: Localized; awaitingVerification?: boolean }[];
  };
};

/** 04 Assembly constituency. */
export type AssemblyConstituency = PlaceBase & {
  /** "MLA: Not added yet", when `people` has no MLA (#246). */
  missing?: Localized;
};

/** Lok Sabha constituency (04 template, plain hero). */
export type LokSabhaPlace = PlaceBase & {
  /**
   * With a past election chosen (`?election=`): a note on each section whose data is from that election (`chain`,
   * `localBodies`), and on "Who represents" (`people`) while it still shows today's MP.
   */
  notices?: { chain?: Localized; people?: Localized; localBodies?: Localized };
};

export type Place =
  | { kind: "assembly"; place: AssemblyConstituency }
  | { kind: "lok-sabha"; place: LokSabhaPlace }
  | { kind: "municipality"; place: LocalBodyPlace }
  | { kind: "corporation"; place: LocalBodyPlace }
  | { kind: "panchayat"; place: LocalBodyPlace };

/** 07 Ward: one ward of a local body (route /ward/[slug]). */
export type Ward = {
  /** The API ID. */
  id: string;
  slug: string;
  name: Localized;
  /** Browser title: the name with its number and local body, as ward names and numbers repeat (#62). */
  pageTitle: Localized;
  /** The name awaits a check (the "?" mark beside the title). */
  nameAwaiting?: boolean;
  district: PlaceDistrict | null;
  header: { eyebrow: Localized; summary: Localized };
  /** Breadcrumb items between the district and this page (constituency go:04, local body go:05). */
  parents: { name: Localized; href: string }[];
  peopleTitle: Localized;
  /** Body line under the Head. */
  peopleIntro: Localized;
  /** The ward lies in two Assembly seats and lists both MLAs: the page says why (#130). */
  twoSeats: boolean;
  /** Ward councillor → MP, in Figma order. */
  people: Person[];
  /** The offices `people` has nobody for: "Councillor: Not added yet". */
  missing: Localized[];
};

/** Copy shared by every place screen. */
export const placeCopy = {
  /** Anchor of the "Local bodies" block; the chain's local-bodies pill (go:04, this screen) jumps here. */
  localBodiesAnchor: "local-bodies",
  /** Anchor of the "Wards" block; the chain's wards pill (go:05, this screen) jumps here. */
  wardsAnchor: "wards",
};
