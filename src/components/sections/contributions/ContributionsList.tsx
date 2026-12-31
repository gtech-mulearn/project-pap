import Link from "next/link";
import type { ContributionRow } from "@/lib/contributions";
import { formatDate } from "@/lib/dates";
import { localePath, t, type Lang } from "@/lib/i18n";

/**
 * What was done and the day, then the record and the field. The kind of record stands before its name: "Checked" beside
 * a politician's name alone would read as if they had done the checking.
 */
function Row({ lang, row }: { lang: Lang; row: ContributionRow }) {
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-md border-2 border-border bg-card p-4 text-body desk:p-5">
      <p className="text-row-meta text-copy">
        <b>{row.action[lang]}</b> · {formatDate(row.on, lang)}
      </p>
      <h3 className="font-bold wrap-anywhere">
        {row.kind[lang]}
        {row.record && (
          <>
            {": "}
            <Link href={localePath(lang, row.record.href)} prefetch={false} className="underline underline-offset-4 hover:text-emphasis">
              {row.record.name?.[lang] || t(lang, "changes.open_record")}
            </Link>
          </>
        )}
        {" · "}
        {row.field[lang]}
      </h3>
      {/* No page to link (a term, a district's boundary): its ID tells one from the next. */}
      {!row.record && (
        <p className="text-row-meta wrap-anywhere text-copy">
          {t(lang, "changes.record")}: <span translate="no">{row.recordId}</span>
        </p>
      )}
    </li>
  );
}

export function ContributionsList({ lang, rows }: { lang: Lang; rows: ContributionRow[] }) {
  if (rows.length === 0) {
    return <p className="mt-4 border-2 border-dashed border-border bg-card px-6 py-5.5 text-body">{t(lang, "contributions.none")}</p>;
  }
  return (
    <ul className="mt-4 grid gap-2.5">
      {rows.map((row) => (
        <Row key={row.key} lang={lang} row={row} />
      ))}
    </ul>
  );
}
