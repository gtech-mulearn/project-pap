import { awaitsCheck, factValue } from "./format";
import type { Funds } from "./types";

/** The four amounts of a fund, in the order money moves. */
export const FUND_AMOUNTS = ["allocated", "sanctioned", "released", "spent"] as const;

export type FundAmount = {
  kind: (typeof FUND_AMOUNTS)[number];
  /** null when the API has no such amount: the page says why. */
  paise: number | null;
  awaiting: boolean;
  /** The hash12 of the record that states it (/source/{hash12}). */
  source: string | null;
};

/** All four amounts of a fund position, the missing ones included. */
export function fundAmounts(position: Funds["positions"][number]): FundAmount[] {
  return FUND_AMOUNTS.map((kind) => {
    const fact = position[`${kind}_paise`];
    return { kind, paise: factValue(fact), awaiting: awaitsCheck(fact), source: fact?.source ?? null };
  });
}
