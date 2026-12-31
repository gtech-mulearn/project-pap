import Link from "next/link";
import { PartyChip } from "@/components/badges";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { isExecutiveLevel } from "@/lib/api/adapters/offices";
import { pick } from "@/lib/api/format";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { CurrentOffice, PersonOverview } from "@/lib/person";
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
 * An office's name in caps: a Minister's names their departments ("Minister for Fisheries …"), any other its place
 * ("Chief Minister · Keralam"), as does a Minister's with no departments on record.
 */
function OfficeTitle({ lang, office, className }: { lang: Lang; office: CurrentOffice; className: string }) {
  const role = pick(office.role, lang);
  const departments = office.level === "minister" ? pick(office.portfolio, lang) : null;
  // The API's text is usually the whole title; the role is added when it lists the departments only.
  const isWholeTitle = departments && /minister|മന്ത്രി/i.test(departments);
  return (
    <p className={cn("text-emphasis uppercase", className)}>
      {isWholeTitle ? departments : `${role} · ${departments ?? pick(office.place, lang)}`}
      {departments && office.awaiting?.portfolio && <VerifyMark lang={lang} />}
    </p>
  );
}

/** An office's own dates, then the records behind it. */
function OfficeTerm({ lang, office }: { lang: Lang; office: CurrentOffice }) {
  const dates = officeDates(lang, office);
  return (
    <>
      {dates && (
        <p className="flex items-center gap-1.5 text-body font-bold text-copy">
          {dates}
          {office.awaiting?.start && <VerifyMark lang={lang} />}
        </p>
      )}
      <OfficeSources lang={lang} sources={office.sources} />
    </>
  );
}

/**
 * Figma V6/Person header (558:8352), left part: avatar, office, the page's one h1, role, term and party; then every
 * other office they hold now, each with its own dates. Each "Since" date names its source.
 * A Chief Minister's or Minister's office leads, larger, above their seat.
 */
export function PersonHeader({ lang, person, className }: PersonHeaderProps) {
  const name = pick(person.name, lang) ?? "";
  const [eyebrow, role] = officeLines(lang, person);
  const [main, ...others] = person.offices;
  const ministry = others.find((o) => isExecutiveLevel(o.level));
  const listed = others.filter((o) => o !== ministry);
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
        {ministry ? (
          <OfficeTitle lang={lang} office={ministry} className="text-office-title" />
        ) : (
          <p className="text-eyebrow text-emphasis uppercase">{eyebrow}</p>
        )}
        <h1 className="flex flex-wrap items-center gap-x-2.5 text-person-name-phone wrap-anywhere desk:text-person-name">
          {name}
          {person.awaiting?.name && <VerifyMark lang={lang} />}
        </h1>
        {ministry && (
          <>
            <div className="mt-2">
              <OfficeTerm lang={lang} office={ministry} />
            </div>
            <p className="mt-3 text-eyebrow text-emphasis uppercase">{eyebrow}</p>
          </>
        )}
        <p className={cn("text-body font-bold text-copy", !ministry && "mt-2")}>{role}</p>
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
                  <Link href={localePath(lang, routes.party(person.partySlug))} className="rounded-pill">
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
        {listed.length > 0 && (
          <ul className="mt-3 flex flex-col gap-2">
            {listed.map((office, i) => (
              <li key={i}>
                <OfficeTitle lang={lang} office={office} className="text-eyebrow" />
                <OfficeTerm lang={lang} office={office} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
