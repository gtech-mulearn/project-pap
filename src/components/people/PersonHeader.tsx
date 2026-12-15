import { PartyChip } from "@/components/badges";
import { pick } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "./PersonAvatar";
import type { PersonHeaderProps } from "./people.types";

/** Figma V6/Person header (558:8352), left part: avatar, office, the page's one h1, role, term and party. */
export function PersonHeader({ lang, person, className }: PersonHeaderProps) {
  const name = pick(person.name, lang) ?? "";
  const seat = pick(person.seat.name, lang) ?? "";
  const isMp = person.level === "mp";
  return (
    <div className={cn("flex items-center gap-4 desk:gap-6", className)}>
      <PersonAvatar
        size="xl"
        tone={isMp ? "alt" : undefined}
        photo={person.photo}
        name={name}
        fallback={initials(pick(person.name, "en") ?? "")}
      />
      <div className="flex min-w-0 flex-col">
        <p className="text-eyebrow text-emphasis uppercase">{t(lang, isMp ? "person.mp_eyebrow" : "person.mla_eyebrow", { seat })}</p>
        <h1 className="text-person-name-phone desk:text-person-name">{name}</h1>
        <p className="mt-2 text-body font-bold text-copy">{t(lang, isMp ? "person.mp_role" : "person.mla_role", { seat })}</p>
        {(person.term || person.party) && (
          <p className="mt-1 flex flex-wrap items-center gap-2.5 text-body font-bold text-copy">
            {person.term && <span>{t(lang, "person.term", person.term)}</span>}
            {person.party && <PartyChip party={person.party} />}
          </p>
        )}
      </div>
    </div>
  );
}
