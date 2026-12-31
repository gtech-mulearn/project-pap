import Link from "next/link";
import { Card } from "@/components/ui";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { liveCopy } from "@/data/live-copy";
import { formatCount } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ElectionRowProps, ElectionsSectionProps } from "./people.types";

/**
 * One number of an election: its label, the number and a bar, on the scale of the votes polled. Without that total
 * there is no scale, so no bar. The words say everything, so the bar is hidden from screen readers.
 */
function ElectionRow({ lang, label, count, awaiting = false, total, bar, narrow, className }: ElectionRowProps) {
  return (
    <span className={cn("grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1", !narrow && "desk:col-span-3 desk:grid-cols-subgrid", className)}>
      <span className="min-w-0 text-note wrap-anywhere">{label}</span>
      {count !== null && (
        <span className={cn("flex items-center justify-end gap-1.5 text-panel-title", !narrow && "desk:col-start-3")}>
          {formatCount(count)}
          {awaiting && <VerifyMark lang={lang} />}
        </span>
      )}
      {count !== null && total !== null && (
        <span aria-hidden="true" className={cn("col-span-2", !narrow && "desk:col-span-1 desk:col-start-2 desk:row-start-1")}>
          <span
            className={cn("block h-5.5 min-w-1.5 rounded-xs border border-border", bar)}
            style={{ width: `${Math.min((count / total) * 100, 100)}%` }}
          />
        </span>
      )}
    </span>
  );
}

/**
 * Every election a person in office stood in, newest first (#131). A card opens the seat's result, which has the vote
 * sources, as on the candidate page. Only a recorded win is named; without one the card never says "lost".
 */
export function ElectionsSection({ lang, elections, narrow = false, className }: ElectionsSectionProps) {
  if (elections.length === 0) return null;
  return (
    <section aria-labelledby="elections" className={cn("flex flex-col gap-2", className)}>
      <h2 id="elections" className="text-section-heading wrap-anywhere">
        {liveCopy.person.elections[lang]}
      </h2>
      <ul className="flex flex-col gap-3">
        {elections.map(({ id, year, name, seat, party, partyAwaiting, won, marginVotes, polled, votes, href }) => {
          const row = { lang, narrow, total: polled?.count ?? null };
          return (
            <li key={id}>
              <Card asChild className="gap-3 p-4 transition-colors hover:bg-accent">
                <Link href={localePath(lang, href)}>
                  <span className="flex items-baseline gap-2.5">
                    <span className="text-office-title">{year}</span>
                    <span className="min-w-0 flex-1 text-note text-copy wrap-anywhere">
                      {[name[lang], seat[lang], party?.[lang]].filter(Boolean).join(" · ")}
                      {partyAwaiting && <> <VerifyMark lang={lang} /></>}
                    </span>
                    <span aria-hidden="true" className="text-row-title text-emphasis">
                      ›
                    </span>
                  </span>
                  {(polled || votes || won) && (
                    // The rows share these columns, so their bars start together and have one scale, however long a number is.
                    <span className={cn("grid gap-3", !narrow && "desk:grid-cols-[minmax(12rem,max-content)_1fr_minmax(7rem,max-content)]")}>
                      {polled && <ElectionRow {...row} label={t(lang, "person.votes_polled")} {...polled} bar="bg-meter-track" />}
                      {votes && <ElectionRow {...row} label={t(lang, "person.votes_received")} {...votes} bar="bg-meter-fill" />}
                      {won && (
                        <ElectionRow
                          {...row}
                          label={marginVotes === null ? liveCopy.person.won[lang] : t(lang, "person.won_by")}
                          count={marginVotes}
                          bar="bg-status-bar-done"
                          className="font-bold text-status-done-fg"
                        />
                      )}
                    </span>
                  )}
                </Link>
              </Card>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
