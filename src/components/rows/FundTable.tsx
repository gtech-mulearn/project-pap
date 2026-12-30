import Link from "next/link";
import { liveCopy } from "@/data/live-copy";
import { formatPaise } from "@/lib/api/format";
import type { FundAmount } from "@/lib/api/fund-amounts";
import { formatDate } from "@/lib/dates";
import { localePath, t, type Lang, type Localized, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { VerifyMark } from "@/components/ui/VerifyMark";

const COPY: Record<FundAmount["kind"], { label: MessageKey; source: MessageKey }> = {
  allocated: { label: "funds.allocated", source: "funds.allocated_source" },
  sanctioned: { label: "records.project.sanctioned", source: "records.project.sanctionedSource" },
  released: { label: "records.project.released", source: "records.project.releasedSource" },
  spent: { label: "records.project.spent", source: "records.project.spentSource" },
};

type FundTableProps = {
  lang: Lang;
  /** The fund's name, for screen readers. */
  name: string;
  amounts: FundAmount[];
  asOf?: string | null;
  /** Why an amount is missing (coverage register); null: "Not added yet". */
  missing: Localized | null;
  /** The allocation is a running total for the term (MPLADS), not the year's. */
  termTotal?: boolean;
};

/** A fund's four amounts with their sources and the date of the statement; a missing one says why (#135). */
export function FundTable({ lang, name, amounts, asOf, missing, termTotal = false }: FundTableProps) {
  return (
    <div className="text-row-meta">
      {asOf && <p className="text-muted-foreground">{t(lang, "funds.as_of", { date: formatDate(asOf, lang) })}</p>}
      <table className="w-full">
        <caption className="sr-only">{name}</caption>
        <tbody>
          {amounts.map(({ kind, paise, awaiting, source }) => (
            <tr key={kind} className="border-t border-border/20 first:border-t-0">
              <th scope="row" className="py-1.5 pr-3 text-left align-baseline font-normal">
                {t(lang, kind === "allocated" && termTotal ? "funds.allocated_term" : COPY[kind].label)}
              </th>
              {paise === null ? (
                <td colSpan={2} className="py-1.5 text-right align-baseline text-muted-foreground">
                  {(missing ?? liveCopy.notAddedYet)[lang]}
                </td>
              ) : (
                <>
                  <td className="py-1.5 text-right align-baseline font-bold whitespace-nowrap">
                    {formatPaise(paise, lang)}
                    {awaiting && (
                      <span className="ml-1.5">
                        <VerifyMark lang={lang} />
                      </span>
                    )}
                  </td>
                  <td className="w-px py-1.5 pl-3 text-right align-baseline whitespace-nowrap">
                    {source && (
                      <Link href={localePath(lang, routes.record(source))} aria-label={t(lang, COPY[kind].source)} className="underline underline-offset-4">
                        {t(lang, "records.source")}
                      </Link>
                    )}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
