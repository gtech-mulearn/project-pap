import Link from "next/link";
import { v6Href } from "@/lib/district";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { PartyTag } from "./PartyTag";
import type { LevelRowsProps } from "./places.types";

/** Figma 10 level rows: ward up to Lok Sabha, each with its level, the person, the office and the party chip, then when they took office and its source. */
export function LevelRows({ lang, people, className }: LevelRowsProps) {
  return (
    <ul className={cn("flex max-w-180 flex-col gap-2.5", className)}>
      {people.map((person) => (
        <li key={person.href} className="overflow-hidden rounded-[18px] border-2 border-border bg-card">
          <Link
            href={v6Href(lang, person.href)}
            className="grid min-h-17.25 grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-[16px] px-3.5 py-2.5 -outline-offset-2 hover:bg-accent desk:grid-cols-[7.75rem_auto_1fr_auto]"
          >
            <span className="col-span-3 text-xs font-bold text-emphasis desk:col-span-1">{person.label[lang]}</span>
            <Avatar text={person.initials} photo={person.photo} />
            <span className="min-w-0">
              <span className="block text-row-title">{person.name[lang]}</span>
              <span className="block text-[13.33px] leading-snug text-muted-foreground">{person.role[lang]}</span>
            </span>
            <span className="flex items-center gap-2">
              <PartyTag lang={lang} party={person.party} className="max-w-20" />
              {person.partyAwaiting && <VerifyMark lang={lang} />}
            </span>
          </Link>
          {person.start && (
            <p className="flex flex-wrap items-center gap-x-1.5 px-3.5 pb-2 text-note text-muted-foreground desk:pl-37.5">
              {person.start.text?.[lang] ?? t(lang, "placePage.noStart")}
              {person.start.awaiting && <VerifyMark lang={lang} />}
              {person.start.source && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link
                    href={localePath(lang, routes.record(person.start.source))}
                    prefetch={false}
                    aria-label={`${t(lang, "records.source")}: ${person.name[lang]}`}
                    className="py-1 underline underline-offset-4 hover:text-emphasis"
                  >
                    {t(lang, "records.source")}
                  </Link>
                </>
              )}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
