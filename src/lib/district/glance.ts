import { formatDate } from "@/lib/dates";
import { formatCrore } from "@/lib/format";
import { t, type Lang } from "@/lib/i18n";
import type { DistrictGlance, GlanceFigure, SelectedTerms } from "@/lib/mock-data.types";
import type { GlanceValues } from "./district.types";

/** What a card shows for a figure the API has not loaded or could not send: a dash, never 0. */
export const GLANCE_MISSING = "—";

const PAISE_PER_CRORE = 1e9;

/** "₹40.25" from paise, or the dash. */
function crore(paise: GlanceFigure, lang: Lang): string {
  return typeof paise === "number" ? `${t(lang, "glance.rupee")}${formatCrore(paise / PAISE_PER_CRORE, lang)}` : GLANCE_MISSING;
}

/** The note after a card's label: why a figure is a dash. */
function note(figure: GlanceFigure, lang: Lang): string {
  if (figure === "notAdded") return t(lang, "glance.notAdded");
  if (figure === "error") return t(lang, "glance.error");
  return "";
}

/** A total's note: an error in any part wins over "not added". */
const worst = (...figures: GlanceFigure[]): GlanceFigure =>
  figures.includes("error") ? "error" : figures.find((f) => f === "notAdded") ?? 0;

/**
 * Adapter: the glance record, in the chosen terms, to the strings the four cards show. Totals are worked out here,
 * never stored; a total with a missing part is a dash, not the parts that are known.
 */
export function toGlanceValues(glance: DistrictGlance, district: string, lang: Lang, terms: SelectedTerms): GlanceValues {
  const mp = glance.mp[terms.lokSabha] ?? 0;
  const mla = glance.mla[terms.assembly] ?? 0;
  const { mlaFundsPaise: mlaFunds, mpFundsPaise: mpFunds } = glance;
  const funds = typeof mlaFunds === "number" && typeof mpFunds === "number" ? mlaFunds + mpFunds : worst(mlaFunds, mpFunds);
  return {
    district,
    reps: String(mp + mla),
    mp: String(mp),
    mla: String(mla),
    works: typeof glance.works === "number" ? String(glance.works) : GLANCE_MISSING,
    worksNote: note(glance.works, lang),
    seats: String(glance.seats),
    funds: crore(funds, lang),
    fundsNote: note(funds, lang),
    mlaFunds: crore(mlaFunds, lang),
    mpFunds: crore(mpFunds, lang),
    // Only an MP fund's figure has a date: it is allocated so far this term, never spent, released or a year's.
    mpFundsNote:
      typeof mpFunds === "number" && glance.mpFundsAsOf
        ? t(lang, "glance.funds.mpTerm", { amount: crore(mpFunds, lang), date: formatDate(glance.mpFundsAsOf, lang) })
        : "",
    plan: crore(glance.planFundPaise, lang),
    planNote: note(glance.planFundPaise, lang),
  };
}
