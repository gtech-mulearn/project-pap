"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import type { ContributionRow, ContributionsPage } from "@/lib/contributions";
import { fetchMoreContributions } from "@/lib/contributions/actions";
import { formatDate } from "@/lib/dates";
import { localePath, t, type Lang } from "@/lib/i18n";

/** A row as on the change log (#114): what was done, the kind of record and the day, then the record and the field. */
function Row({ lang, row }: { lang: Lang; row: ContributionRow }) {
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-md border-2 border-border bg-card p-4 text-body desk:p-5">
      <p className="text-row-meta text-copy">
        <b>{row.action[lang]}</b> · {row.kind[lang]} · {formatDate(row.on, lang)}
      </p>
      <h3 className="font-bold wrap-anywhere">
        {row.record && (
          <>
            <Link href={localePath(lang, row.record.href)} prefetch={false} className="underline underline-offset-4 hover:text-emphasis">
              {row.record.name?.[lang] || t(lang, "changes.open_record")}
            </Link>
            {" · "}
          </>
        )}
        {row.field[lang]}
      </h3>
      {/* No page to link (a term, a case, a step): its ID tells one from the next. */}
      {!row.record && (
        <p className="text-row-meta wrap-anywhere text-copy">
          {t(lang, "changes.record")}: <span translate="no">{row.recordId}</span>
        </p>
      )}
    </li>
  );
}

/** The rows, and "Show more", which adds the next page under them. */
export function ContributionsList({ lang, page }: { lang: Lang; page: ContributionsPage }) {
  const [{ rows, next }, setList] = useState({ rows: page.rows, next: page.next });
  const [failed, setFailed] = useState(false);
  const [loading, startLoading] = useTransition();

  const more = (after: string) =>
    startLoading(async () => {
      try {
        const added = await fetchMoreContributions(page.action, after);
        setList({ rows: [...rows, ...added.rows], next: added.next });
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });

  if (rows.length === 0) {
    return <p className="mt-4 border-2 border-dashed border-border bg-card px-6 py-5.5 text-body">{t(lang, "contributions.none")}</p>;
  }
  return (
    <>
      <ul className="mt-4 grid gap-2.5">
        {rows.map((row) => (
          <Row key={row.key} lang={lang} row={row} />
        ))}
      </ul>
      {failed && (
        <p role="alert" className="mt-4 text-body font-bold text-destructive">
          {t(lang, "contributions.failed")}
        </p>
      )}
      {next && (
        <Button type="button" variant="outline" className="mt-6" disabled={loading} onClick={() => more(next)}>
          {t(lang, loading ? "reader.loading" : "reader.messages.more")}
        </Button>
      )}
    </>
  );
}
