"use client";

import { usePersonOverview } from "@/hooks";
import { pick } from "@/lib/api/format";
import { t, type Lang } from "@/lib/i18n";
import type { PersonOverview } from "@/lib/person";
import { OfficeCard } from "./OfficeCard";
import { PersonShell } from "./PersonShell";
import { ProfileSection } from "./ProfileSection";
import type { PersonViewProps } from "./people.types";

/** The office card of a local body head (Figma 15, 15a, 15c). Figma gives a president's card no body or duties. */
function headOffice(lang: Lang, { level, seat, term }: PersonOverview) {
  const body = pick(seat.name, lang) ?? "";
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
 * Desktop and Phone · 15 · Mayor · Kochi (Figma 595:92269, 595:92839), also a municipality's chairperson (15a) and a
 * panchayat's president (15c): one page, the profile beside the political position.
 * Left out while the API has no data for them: contact details, and "Explore the record" (manifesto, funds and debt).
 */
export function LocalHeadView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  if (!person) return null;
  const office = headOffice(lang, person);
  return (
    <PersonShell lang={lang} person={person} active="overview">
      <div className="flex flex-col desk:flex-row desk:items-start desk:gap-7">
        <div className="min-w-0 desk:flex-1">
          <ProfileSection lang={lang} person={person} />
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
        </aside>
      </div>
    </PersonShell>
  );
}
