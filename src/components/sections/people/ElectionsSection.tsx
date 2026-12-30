import Link from "next/link";
import { Badge, Item } from "@/components/ui";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { liveCopy } from "@/data/live-copy";
import { formatCount } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ElectionsSectionProps } from "./people.types";

/**
 * Every election a person in office stood in, newest first (#131). A card opens the seat's result, which has the vote
 * sources, as on the candidate page. Only a recorded win gets a tag; without one the card never says "lost".
 */
export function ElectionsSection({ lang, elections, narrow = false, className }: ElectionsSectionProps) {
  if (elections.length === 0) return null;
  return (
    <section aria-labelledby="elections" className={cn("flex flex-col gap-2", className)}>
      <h2 id="elections" className="text-section-heading">
        {liveCopy.person.elections[lang]}
      </h2>
      <ul className={cn("grid gap-2.5", !narrow && "desk:grid-cols-2")}>
        {elections.map(({ id, year, name, seat, party, partyAwaiting, won, marginVotes, votes, href }) => (
          <li key={id} className="min-w-0">
            <Item asChild variant="row" size="row" className="h-full flex-col items-stretch">
              <Link href={localePath(lang, href)}>
                <span className="flex items-center justify-between gap-3">
                  <span className="text-stat">{year}</span>
                  <span aria-hidden="true" className="text-row-title text-emphasis">
                    ›
                  </span>
                </span>
                <span className="text-note text-copy wrap-anywhere">
                  {[name[lang], seat[lang], party?.[lang]].filter(Boolean).join(" · ")}
                  {partyAwaiting && <> <VerifyMark lang={lang} /></>}
                </span>
                {won && (
                  <Badge variant="status" className="max-w-full shrink bg-status-done-bg whitespace-normal text-status-done-fg">
                    {marginVotes === null ? liveCopy.person.won[lang] : t(lang, "person.won_by_votes", { votes: formatCount(marginVotes) })}
                  </Badge>
                )}
                {votes && (
                  <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 text-note">
                    <span className="text-muted-foreground">{t(lang, "person.votes_received")}</span>
                    <span className="flex items-center gap-1.5 font-bold">
                      {formatCount(votes.count)}
                      {votes.pct !== null && ` (${votes.pct}%)`}
                      {votes.awaiting && <VerifyMark lang={lang} />}
                    </span>
                  </span>
                )}
              </Link>
            </Item>
          </li>
        ))}
      </ul>
    </section>
  );
}
