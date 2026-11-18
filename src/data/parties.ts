/** Parties used in the mock data. Colours are the Figma party-* variables; dots are the Figma exports. */
export const parties = {
  iuml: { short: "IUML", colour: "var(--color-party-iuml)", dot: "/assets/parties/iuml.svg" },
  bjp: { short: "BJP", colour: "var(--color-party-bjp)", dot: "/assets/parties/bjp.svg" },
} as const;

export type PartyId = keyof typeof parties;
