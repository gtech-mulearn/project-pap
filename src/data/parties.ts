import { pick } from "@/lib/api/format";
import type { LangMap, PartyRefApi } from "@/lib/api/types";
import { mapLocalized, t, type Localized } from "@/lib/i18n";

/** A party in view data: its short name only. Every party is drawn in the same neutral style. */
export type PartyRef = {
  short: LangMap;
  /** Set when `short` is not a party's name: each has its own label (party.independent, …). */
  status?: "independent" | "not_on_record" | "name_not_added";
};

/** An API party as a PartyRef. "IND" only when the API says independent; a missing party or name is "—", never guessed. */
export function partyFromApi(party: PartyRefApi | null | undefined): PartyRef {
  if (!party) return { short: { en: "—" } };
  if (party.independent) return { short: { en: "IND" }, status: "independent" };
  if (party.id === null) return { short: { en: "—" }, status: "not_on_record" };
  const short: LangMap = Object.fromEntries(Object.entries(party.short_name ?? {}).filter(([, name]) => name?.trim()));
  return pick(short, "en") ? { short } : { short: { en: "—" }, status: "name_not_added" };
}

/** A party as the reader sees it: its short name or "IND"; where that would be "—" for a known reason, the reason. */
export function partyText({ short, status }: PartyRef): Localized {
  return mapLocalized((lang) => (status && status !== "independent" ? t(lang, `party.${status}`) : (pick(short, lang) ?? "—")));
}
