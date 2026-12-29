import Link from "next/link";
import { v6Href } from "@/lib/district";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { PartyTag } from "./PartyTag";
import type { LevelRowsProps } from "./places.types";

/** Figma 10 level rows: ward up to Lok Sabha, each with its level, the person, the office and the party chip. */
export function LevelRows({ lang, people, className }: LevelRowsProps) {
  return (
    <ul className={cn("flex max-w-180 flex-col gap-2.5", className)}>
      {people.map((person) => (
        <li key={person.href}>
          <Link
            href={v6Href(lang, person.href)}
            className="grid min-h-17.25 grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-[18px] border-2 border-border bg-card px-3.5 py-2.5 hover:bg-accent desk:grid-cols-[7.75rem_auto_1fr_auto]"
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
        </li>
      ))}
    </ul>
  );
}
