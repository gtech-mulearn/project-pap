import { cache } from "react";
import { personRow, type PersonRowData } from "@/lib/api/adapters/common";
import { awaitsCheck, factValue, pick } from "@/lib/api/format";
import { getParty, listParties } from "@/lib/api/services";
import type { LangMap, Level, PartyDetail, PartyListItem, Representative } from "@/lib/api/types";

/** One front of a party, or one party of a front, with its dates. `slug` null: no page to link to. */
export type PartyLinkRow = {
  slug: string | null;
  short: string;
  name: LangMap;
  from: string | null;
  to: string | null;
  current: boolean;
  awaiting: boolean;
};

type PartyManifestoRow = {
  id: string;
  title: LangMap;
  titleAwaiting: boolean;
  election: LangMap | null;
  promiseCount: number;
  issued: string | null;
  source: string | null;
};

/** Everything the party page shows. Every party and front gets the same page (rule 9). */
export type PartyPage = {
  id: string;
  slug: string;
  kind: "party" | "front";
  name: LangMap;
  short: string;
  nameAwaiting: boolean;
  /** A party's fronts, or a front's parties: alphabetical by short name, never ranked. */
  links: PartyLinkRow[];
  /** Seats held now, in the official order of offices. */
  seats: { level: Level; count: number }[];
  /** Its current MPs, MLAs and local body heads, alphabetical by name. */
  people: PersonRowData[];
  /** Manifestos it issued, newest election first (the API's order). */
  manifestos: PartyManifestoRow[];
};

const SEAT_ORDER: Level[] = ["mp", "mla", "local_body_head", "ward_member"];

const byText = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" });

/** The party page from GET /parties/{id}; `slugs` maps each party's API ID to its slug (from GET /parties). */
export function partyPage(detail: PartyDetail, slugs: ReadonlyMap<string, string>): PartyPage {
  const short = pick(factValue(detail.short_name), "en") ?? detail.slug;
  const name = factValue(detail.name) ?? { en: short };
  const links = (detail.kind === "front" ? detail.members : detail.fronts) ?? [];
  return {
    id: detail.id,
    slug: detail.slug,
    kind: detail.kind,
    name,
    short,
    nameAwaiting: awaitsCheck(detail.name),
    links: links
      .flatMap((m) => {
        const other = m.party ?? m.front;
        if (!other) return [];
        const otherShort = pick(other.short_name, "en") ?? other.id;
        return [
          {
            slug: slugs.get(other.id) ?? null,
            short: otherShort,
            name: other.name ?? { en: otherShort },
            from: factValue(m.from_on) ?? null,
            to: factValue(m.to_on) ?? null,
            current: m.is_current,
            awaiting: awaitsCheck(m.from_on) || (m.to_on?.value != null && awaitsCheck(m.to_on)),
          },
        ];
      })
      .sort((a, b) => byText(a.short, b.short) || byText(a.from ?? "", b.from ?? "")),
    seats: SEAT_ORDER.flatMap((level) => (detail.seats[level] ? [{ level, count: detail.seats[level] }] : [])),
    people: detail.representatives
      .map((holder) => personRow({ ...holder, for_place: holder.place } as Representative))
      .sort((a, b) => byText(a.name.en, b.name.en)),
    manifestos: detail.manifestos.map((m) => ({
      id: m.id,
      title: factValue(m.title) ?? m.election?.name ?? { en: m.id },
      titleAwaiting: awaitsCheck(m.title),
      election: m.election?.name ?? null,
      promiseCount: m.promise_count,
      issued: factValue(m.issued_on) ?? null,
      source: m.source?.id ?? null,
    })),
  };
}

/** Each party's and front's slug by API ID, for links; empty when the list cannot be read. */
export async function partySlugs(): Promise<ReadonlyMap<string, string>> {
  const parties: PartyListItem[] = await listParties().catch(() => []);
  return new Map(parties.map((p) => [p.id, p.slug]));
}

/** The party page for /party/[slug]; null for a slug no party or front has. */
export const loadPartyPage = cache(async (slug: string): Promise<PartyPage | null> => {
  const parties = await listParties();
  const party = parties.find((p) => p.slug === slug);
  if (!party) return null;
  const detail = await getParty(party.id);
  return detail ? partyPage(detail, new Map(parties.map((p) => [p.id, p.slug]))) : null;
});
