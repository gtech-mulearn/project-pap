/** Parties used in the mock data. Colours are the Figma party-* variables; dots are the Figma exports. */
export const parties = {
  iuml: { short: "IUML", colour: "var(--color-party-iuml)", dot: "/assets/parties/iuml.svg" },
  bjp: { short: "BJP", colour: "var(--color-party-bjp)", dot: "/assets/parties/bjp.svg" },
  inc: { short: "INC", colour: "var(--color-party-inc)", dot: "/assets/parties/inc.svg" },
  cpim: { short: "CPI(M)", colour: "var(--color-party-cpim)", dot: "/assets/parties/cpim.svg" },
  ind: { short: "IND", colour: "var(--color-party-ind)", dot: "/assets/parties/ind.svg" },
} as const;

export type PartyId = keyof typeof parties;
