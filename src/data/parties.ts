import type { PartyRefApi } from "@/lib/api/types";

/** Parties used in the mock data. Colours are the Figma party-* variables; dots are the Figma exports. */
export const parties = {
  iuml: { short: "IUML", colour: "var(--color-party-iuml)", dot: "/assets/parties/iuml.svg" },
  bjp: { short: "BJP", colour: "var(--color-party-bjp)", dot: "/assets/parties/bjp.svg" },
  inc: { short: "INC", colour: "var(--color-party-inc)", dot: "/assets/parties/inc.svg" },
  cpim: { short: "CPI(M)", colour: "var(--color-party-cpim)", dot: "/assets/parties/cpim.svg" },
  ind: { short: "IND", colour: "var(--color-party-ind)", dot: "/assets/parties/ind.svg" },
} as const;

export type PartyId = keyof typeof parties;

/** How a party is drawn: short name, ring colour, chip dot. */
export type PartyStyle = { short: string; colour: string; dot: string };

/** A party in view data: one of the drawn parties, or any other party's own style. */
export type PartyRef = PartyId | PartyStyle;

export function partyStyle(party: PartyRef): PartyStyle {
  return typeof party === "string" ? parties[party] : party;
}

/** API party IDs with a Figma colour (CPI(M) has two IDs on the server). */
const knownApiParties: Record<string, PartyId> = {
  "pap-party:in/iuml": "iuml",
  "pap-party:in/bjp": "bjp",
  "pap-party:in/inc": "inc",
  "pap-party:in/cpi_m": "cpim",
  "pap-party:in/cpim": "cpim",
};

/**
 * An API party as a PartyRef. Figma has colours for five parties only: any other party keeps its real short name
 * on the neutral grey of "IND". A missing party (not recorded) is shown as "—", never guessed.
 */
export function partyFromApi(party: PartyRefApi | null | undefined): PartyRef {
  if (!party) return { ...parties.ind, short: "—" };
  if (party.independent || party.id === null) return "ind";
  const known = knownApiParties[party.id];
  if (known) return known;
  return { ...parties.ind, short: party.short_name?.en ?? party.id.replace(/^pap-party:in\//, "").toUpperCase() };
}
