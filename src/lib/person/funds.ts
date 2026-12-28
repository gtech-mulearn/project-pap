import { awaitsCheck, factValue } from "@/lib/api/format";
import { getFunds } from "@/lib/api/services";
import type { Funds } from "@/lib/api/types";
import { findOffice } from "./person";
import type { PersonFund } from "./person.types";

/** An API fund position in the shape the Funds tab draws. Spent money is left out on purpose (never "spent"). */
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
    awaiting: [position.allocated_paise, position.sanctioned_paise, position.released_paise].some((f) => awaitsCheck(f)),
  };
}

/** The fund positions of a sitting MLA's or MP's seat, or null while the API says funds are not added yet. */
export async function loadPersonFunds(slug: string): Promise<PersonFund[] | null> {
  const office = await findOffice(slug);
  if (!office) return null;
  const funds = await getFunds(office.place.id);
  if (funds.coverage.funds !== "available") return null;
  return funds.positions.map(toPersonFund);
}
