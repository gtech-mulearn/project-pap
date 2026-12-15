import { formatCrore } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import type { DistrictGlance } from "@/lib/mock-data.types";
import type { GlanceValues } from "./district.types";

/** Adapter: the glance record to the strings the four cards show. Totals are worked out here, never stored. */
export function toGlanceValues(glance: DistrictGlance, district: string, lang: Lang): GlanceValues {
  return {
    district,
    reps: String(glance.mp + glance.mla),
    mp: String(glance.mp),
    mla: String(glance.mla),
    works: String(glance.works),
    seats: String(glance.seats),
    funds: formatCrore(glance.mlaFundsCr + glance.mpFundsCr, lang),
    mlaFunds: formatCrore(glance.mlaFundsCr, lang),
    mpFunds: formatCrore(glance.mpFundsCr, lang),
    plan: formatCrore(glance.planFundCr, lang),
  };
}
