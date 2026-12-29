import Link from "next/link";
import { PartyChip } from "@/components/badges";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { pick } from "@/lib/api/format";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { PersonOverview } from "@/lib/person";
import { localBodyCaption, officeDates } from "@/lib/person/office";
import { routes } from "@/lib/routes";
import { initials } from "@/lib/text";
import { cn } from "@/lib/utils";
import { OFFICE_TONE } from "./avatar.variants";
import { OfficeSources } from "./OfficeSources";
import { PersonAvatar } from "./PersonAvatar";
import type { PersonHeaderProps } from "./people.types";

/** The eyebrow and role lines under the name, by office (Figma 13, 14, 15, 15a, 15b, 15c). */
function officeLines(lang: Lang, { level, ward, seat }: PersonOverview) {
  const vars = { seat: pick(seat.name, lang) ?? "", body: pick(seat.name, lang) ?? "", ward: ward ?? "" };
  // Figma 15c names a president's panchayat by kind first: "GRAMA PANCHAYAT · KUNNUKARA".
  if (level === "president") return [localBodyCaption(lang, level, vars.body), t(lang, "person.president_role", vars)];
  if (level === "mayor" || level === "chairperson") {
    const role = ward === null ? (`person.${level}_role` as const) : (`person.${level}_role_ward` as const);
    return [t(lang, `person.${level}_eyebrow`, vars), t(lang, role, vars)];
  }
  return [t(lang, `person.${level}_eyebrow`, vars), t(lang, `person.${level}_role`, vars)];
}

/**
 * Figma V6/Person header (558:8352), left part: avatar, office, the page's one h1, role, term and party; then every
 * other office they hold now, each with its own dates. Each "Since" date names its source.
 */
export function PersonHeader({ lang, person, className }: PersonHeaderProps) {
  const name = pick(person.name, lang) ?? "";
  const [eyebrow, role] = officeLines(lang, person);
  const [main, ...others] = person.offices;
  const mainDates = main && officeDates(lang, main);
  // One office: only the record behind its "Since …" date. Several: every record of each office, as each is listed.
  const sinceSource = main?.start && !main.term?.end ? main.sources.filter((s) => s.id === main.startSourceId) : [];
  return (
    <div className={cn("flex items-center gap-4 desk:gap-6", className)}>
      <PersonAvatar
        size="xl"
        tone={OFFICE_TONE[person.level]}
        photo={person.photo}
        name={name}
        fallback={initials(pick(person.name, "en") ?? "")}
      />
      <div className="flex min-w-0 flex-col">
        <p className="text-eyebrow text-emphasis uppercase">{eyebrow}</p>
        <h1 className="flex flex-wrap items-center gap-x-2.5 text-person-name-phone wrap-anywhere desk:text-person-name">
          {name}
          {person.awaiting?.name && <VerifyMark lang={lang} />}
        </h1>
        <p className="mt-2 text-body font-bold text-copy">{role}</p>
        {(mainDates || person.party) && (
          <p className="mt-1 flex flex-wrap items-center gap-2.5 text-body font-bold text-copy">
            {mainDates && (
              <span className="inline-flex items-center gap-1.5">
                {mainDates}
                {person.awaiting?.term && <VerifyMark lang={lang} />}
              </span>
            )}
            {person.party && (
              <span className="inline-flex items-center gap-1.5">
                {person.partySlug ? (
                  <Link href={localePath(lang, routes.party(person.partySlug))} className="rounded-pill focus-visible:outline-2">
                    <PartyChip lang={lang} party={person.party} className="hover:opacity-90" />
                  </Link>
                ) : (
                  <PartyChip lang={lang} party={person.party} />
                )}
                {person.awaiting?.party && <VerifyMark lang={lang} />}
              </span>
            )}
          </p>
        )}
        <OfficeSources lang={lang} sources={others.length > 0 ? main.sources : sinceSource} className="mt-1" />
        {others.length > 0 && (
          <ul className="mt-3 flex flex-col gap-2">
            {others.map((office, i) => {
              const dates = officeDates(lang, office);
              return (
                <li key={i}>
                  <p className="text-eyebrow text-emphasis uppercase">
                    {pick(office.role, lang)} · {pick(office.place, lang)}
                  </p>
                  {dates && (
                    <p className="flex items-center gap-1.5 text-body font-bold text-copy">
                      {dates}
                      {office.awaiting?.start && <VerifyMark lang={lang} />}
                    </p>
                  )}
                  <OfficeSources lang={lang} sources={office.sources} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
