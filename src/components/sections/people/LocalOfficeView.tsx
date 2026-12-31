"use client";

import { usePersonOverview } from "@/hooks";
import { pick } from "@/lib/api/format";
import { t, type Lang } from "@/lib/i18n";
import type { PersonOverview } from "@/lib/person";
import { ElectionsSection } from "./ElectionsSection";
import { OfficeCard } from "./OfficeCard";
import { PersonShell } from "./PersonShell";
import { ProfileSection } from "./ProfileSection";
import type { PersonElectionsViewProps, PersonProfileViewProps } from "./people.types";

/**
 * The office card of a local body office (Figma 15 to 15c). Figma gives a president's card no body or duties.
 * shortcut: a panchayat member's card reuses the councillor's wording ("the council's plans"); Figma has no 15b for a
 * panchayat.
 */
function localOffice(lang: Lang, { level, seat, term, ward, localBodyType }: PersonOverview) {
  const body = pick(seat.name, lang) ?? "";
  if (level === "councillor" || level === "member") {
    const kind = localBodyType === "mcorp" ? "mcorp" : localBodyType === "gp" ? "gp" : "mty";
    return {
      title: t(lang, `person.office_${level}`, { ward: ward ?? "" }),
      body: term && t(lang, "person.office_ward_body", { body, year: term.start }),
      duties: [t(lang, `person.duty_represents_ward_${kind}`, { ward: ward ?? "" }), t(lang, "person.votes_on_the_council_s_plans")],
    };
  }
  if (level === "mayor") {
    return {
      title: t(lang, "person.office_mayor", { body }),
      body: term && t(lang, "person.office_mayor_body", { year: term.start }),
      duties: [t(lang, "person.duty_heads_council", { body }), t(lang, "person.the_corporation_s_funds_and_loans")],
    };
  }
  if (level === "chairperson") {
    return {
      title: t(lang, "person.office_chairperson", { body }),
      body: term && t(lang, "person.office_chairperson_body", { year: term.start }),
      duties: [t(lang, "person.heads_the_municipal_council_and_chairs"), t(lang, "person.the_municipality_s_plan_fund_and")],
    };
  }
  return { title: t(lang, "person.office_president", { body }), body: null, duties: [] };
}

/**
 * Desktop and Phone · 15 · Mayor · Kochi (Figma 595:92269, 595:92839), also a municipality's chairperson (15a), a
 * ward councillor or member (15b) and a panchayat's president (15c): one page, the profile beside the political
 * position.
 * Left out while the API has no data for them: contact details, and "Explore the record" (manifesto, funds and debt).
 */
export function LocalOfficeView({ lang, slug, elections, declaration }: PersonElectionsViewProps & PersonProfileViewProps) {
  const { data: person } = usePersonOverview(slug);
  if (!person) return null;
  const office = localOffice(lang, person);
  return (
    <PersonShell lang={lang} person={person} active="overview">
      <div className="flex flex-col desk:flex-row desk:items-start desk:gap-7">
        <div className="min-w-0 desk:flex-1">
          {/* Figma 15c gives a president no Profile; the other offices have one. */}
          {person.level !== "president" && <ProfileSection lang={lang} person={person} declaration={declaration} />}
        </div>
        <aside aria-labelledby="position" className="mt-10 flex flex-col desk:mt-12 desk:w-95 desk:shrink-0">
          <h2 id="position" className="text-section-heading">
            {t(lang, "mla.political_position")}
          </h2>
          <OfficeCard
            lang={lang}
            id="office"
            title={office.title}
            body={office.body || null}
            duties={office.duties}
            glyph="thullal2"
            className="mt-20"
          />
          <ElectionsSection lang={lang} elections={elections} narrow className="mt-6" />
        </aside>
      </div>
    </PersonShell>
  );
}
