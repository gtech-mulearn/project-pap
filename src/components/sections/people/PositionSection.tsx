import { Glyph } from "@/components/art";
import { PartyChip } from "@/components/badges";
import { CorporationIcon, PinIcon } from "@/components/icons";
import { PersonAvatar } from "@/components/people";
import { OfficeRow } from "@/components/rows";
import { Card } from "@/components/ui";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { initials } from "@/lib/text";
import type { PositionSectionProps } from "./people.types";

/**
 * Figma 13a (MLA) and 14a (MP) div#tabp: what the office does, then the other offices for the same area.
 * The duties are the same for every MLA and every MP, so they come from the catalog, not the API.
 * On an MP's page Figma also shows one MLA of the seat; it is left out, as nothing says which of the MLAs to show.
 */
export function PositionSection({ lang, person }: PositionSectionProps) {
  const seat = pick(person.seat.name, lang) ?? "";
  const { mp, lokSabha, localBodyCount, localBodyCounts: kinds, assemblyCount } = person;
  const isMp = person.level === "mp";
  const office = isMp
    ? {
        title: t(lang, "person.office_mp", { seat }),
        body: person.term && t(lang, "person.office_mp_body", { year: person.term.start }),
        duties: [
          t(lang, "person.duty_represents_mp", { seat }),
          t(lang, "person.votes_on_union_laws_and_the"),
          t(lang, "person.recommends_works_under_mplads_5_cr"),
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
      <Card asChild className="relative bg-glance p-5.5">
        <section aria-labelledby="office">
          <Glyph name="thullal1" size={78} className="absolute -top-14 right-2 size-19.5" />
          <h2 id="office" className="text-office-title">
            {office.title}
          </h2>
          {office.body && <p className="mt-4 text-note text-muted-foreground">{office.body}</p>}
          <h3 className="mt-4 text-caps-label">{t(lang, "mla.what_this_office_does")}</h3>
          <ul className="mt-1.5 list-disc pl-5 text-body">
            {office.duties.map((duty) => (
              <li key={duty}>{duty}</li>
            ))}
          </ul>
        </section>
      </Card>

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
                // The Lok Sabha seat page is still the v5 page (no language prefix; it reads the language cookie).
                href={person.seat.slug ? `/places/${person.seat.slug}` : undefined}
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
                end={mp.party ? <PartyChip party={mp.party} /> : undefined}
                href={mp.slug ? localePath(lang, routes.office("mp", mp.slug)) : undefined}
              />
            )}
            {localBodyCount !== null && (
              <OfficeRow
                media={<CorporationIcon className="size-9.5 rounded-sm bg-secondary" />}
                title={t(lang, "person.local_body_heads", { count: localBodyCount })}
                meta={t(lang, localMeta, { seat })}
                // The seat page is still the v5 page, served without a language prefix (it reads the language cookie).
                href={person.seat.slug ? `/places/${person.seat.slug}` : undefined}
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
