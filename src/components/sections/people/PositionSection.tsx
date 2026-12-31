import { PartyChip } from "@/components/badges";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { CorporationIcon, PinIcon } from "@/components/icons";
import { PersonAvatar } from "@/components/people";
import { OfficeRow } from "@/components/rows";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { initials } from "@/lib/text";
import { ElectionsSection } from "./ElectionsSection";
import { OfficeCard } from "./OfficeCard";
import type { PositionSectionProps } from "./people.types";

/** What a state office does, by its API level; another office has no duties in the catalog. */
const STATE_DUTIES = { chief_minister: "person.duty_chief_minister", minister: "person.duty_minister" } as const;

/**
 * Figma 13a (MLA) and 14a (MP) div#tabp: what the office does, the person's elections (#131, not in
 * Figma), then the other offices for the same area.
 * A person with several current offices gets one card for each, the page's own first, with its records
 * and dates (the page's own dates are in the header).
 * The duties are the same for every MLA and every MP, so they come from the catalog, not the API.
 * On an MP's page Figma also shows one MLA of the seat; it is left out, as nothing says which of the MLAs to show.
 */
export function PositionSection({ lang, person, elections }: PositionSectionProps) {
  const seat = pick(person.seat.name, lang) ?? "";
  const { mp, lokSabha, localBodyCount, localBodyCounts: kinds, assemblyCount } = person;
  const isMp = person.level === "mp";
  const [main, ...otherOffices] = person.offices;
  const office = isMp
    ? {
        title: t(lang, "person.office_mp", { seat }),
        body: person.term && t(lang, "person.office_mp_body", { year: person.term.start }),
        duties: [
          t(lang, "person.duty_represents_mp", { seat }),
          t(lang, "person.votes_on_union_laws_and_the"),
          t(lang, "person.recommends_works_under_mplads"),
        ],
      }
    : {
        title: t(lang, "person.office_mla", { seat }),
        body: t(lang, "mla.state_legislature_kerala_legislative_assembly_election"),
        duties: [
          t(lang, "person.duty_represents_mla", { seat }),
          t(lang, "mla.votes_on_state_laws_and_the"),
          t(lang, "mla.recommends_works_under_the_mla_asset"),
        ],
      };
  const hasOthers = isMp ? assemblyCount !== null : Boolean(mp) || localBodyCount !== null;
  // Figma's "Municipalities and grama panchayats" is only true for a seat with both and no corporation.
  const localMeta = kinds.gp && kinds.mty && !kinds.mcorp ? "person.local_bodies_mixed" : "person.local_bodies_in";

  return (
    <div className="mt-10 flex flex-col pt-8 desk:mt-12 desk:pt-6">
      <OfficeCard
        lang={lang}
        id="office"
        title={office.title}
        body={office.body || null}
        duties={office.duties}
        office={otherOffices.length > 0 ? main : undefined}
        showDates={false}
        glyph="thullal1"
      />
      {otherOffices.map((other, i) => {
        const duty = STATE_DUTIES[other.level as keyof typeof STATE_DUTIES];
        return (
          <OfficeCard
            key={i}
            lang={lang}
            id={`office-${i + 2}`}
            title={`${pick(other.role, lang)}, ${pick(other.place, lang)}`}
            body={pick(other.portfolio, lang)}
            duties={duty && [t(lang, duty)]}
            office={other}
            className="mt-4"
          />
        );
      })}

      <ElectionsSection lang={lang} elections={elections} className="mt-6" />

      {hasOthers && (
        <section aria-labelledby="others" className="mt-6 flex flex-col gap-2">
          <h2 id="others" className="text-section-heading">
            {t(lang, "person.other_representatives", { seat })}
          </h2>
          <div className="grid gap-2.5 desk:grid-cols-2">
            {isMp && assemblyCount !== null && (
              <OfficeRow
                media={<PinIcon className="size-9.5 rounded-sm bg-secondary p-2" />}
                title={t(lang, assemblyCount === 1 ? "person.assembly_constituencies_one" : "person.assembly_constituencies", {
                  count: assemblyCount,
                })}
                meta={t(lang, "person.each_has_its_own_mla")}
                href={person.seat.slug ? localePath(lang, `/place/${person.seat.slug}`) : undefined}
              />
            )}
            {mp && (
              <OfficeRow
                media={
                  <PersonAvatar
                    tone="alt"
                    photo={mp.photo}
                    name={pick(mp.name, lang) ?? ""}
                    fallback={initials(pick(mp.name, "en") ?? "")}
                  />
                }
                title={pick(mp.name, lang) ?? ""}
                meta={lokSabha ? t(lang, "person.office_mp", { seat: pick(lokSabha.name, lang) ?? "" }) : undefined}
                end={
                  mp.party ? (
                    <>
                      <PartyChip lang={lang} party={mp.party} className="max-w-20" />
                      {mp.partyAwaiting && <VerifyMark lang={lang} />}
                    </>
                  ) : undefined
                }
                href={mp.slug ? localePath(lang, routes.office("mp", mp.slug)) : undefined}
              />
            )}
            {localBodyCount !== null && (
              <OfficeRow
                media={<CorporationIcon className="size-9.5 rounded-sm bg-secondary" />}
                title={t(lang, "person.local_body_heads", { count: localBodyCount })}
                meta={t(lang, localMeta, { seat })}
                href={person.seat.slug ? localePath(lang, `/place/${person.seat.slug}`) : undefined}
              />
            )}
          </div>
          <p className="mt-1.5 border-l-4 border-icon-accent pl-2.5 text-note text-muted-foreground">
            {t(lang, "mla.these_offices_cover_overlapping_areas_with")}
          </p>
        </section>
      )}
    </div>
  );
}
