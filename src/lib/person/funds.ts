import { coverageReason, FUND_DATASETS } from "@/lib/api/adapters/common";
import { factValue } from "@/lib/api/format";
import { fundAmounts } from "@/lib/api/fund-amounts";
import { getFunds, getPlace } from "@/lib/api/services";
import type { Funds } from "@/lib/api/types";
import { findOffice } from "./person";
import type { PersonFund, PersonFunds } from "./person.types";

/** An API fund position in the shape the Funds tab draws. */
export function toPersonFund(position: Funds["positions"][number]): PersonFund {
  return {
    id: position.id,
    year: position.financial_year_start,
    fund: position.fund,
    allocatedPaise: factValue(position.allocated_paise),
    sanctionedPaise: factValue(position.sanctioned_paise),
    releasedPaise: factValue(position.released_paise),
    asOf: position.as_of,
    isLatest: position.is_latest,
    amounts: fundAmounts(position),
  };
}

/** The fund positions of a sitting MLA's or MP's seat, and why an amount is missing; null for anyone else. */
export async function loadPersonFunds(slug: string): Promise<PersonFunds | null> {
  const office = await findOffice(slug);
  if (!office) return null;
  const [funds, seat] = await Promise.all([getFunds(office.place.id), getPlace(office.place.id)]);
  return {
    funds: funds.coverage.funds === "available" ? funds.positions.map(toPersonFund) : null,
    missing: coverageReason(seat?.coverage, FUND_DATASETS),
  };
}
