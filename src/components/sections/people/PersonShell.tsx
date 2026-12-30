import { PersonSky } from "@/components/art";
import { FeedbackLink, ReaderLinks } from "@/components/reader";
import { PageCrumbs, PersonTabs, ShareButton } from "@/components/navigation";
import type { PersonTabId } from "@/components/navigation";
import { InChargeLadder, PersonHeader } from "@/components/people";
import { ChangesLink } from "@/components/sections/changes/ChangesLink";
import { localize, pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { isLocalOffice } from "@/lib/person/office";
import { wardSlug } from "@/lib/api/slugs";
import { routes } from "@/lib/routes";
import { placeTrail } from "../places/trail";
import type { PersonShellProps } from "./people.types";

/** An MP has no Niyamasabha tab. */

/** "Ward 12" in both languages, for the crumbs. */
function wardName(ward: number) {
  return { en: t("en", "person.ward_rung", { ward }), ml: t("ml", "person.ward_rung", { ward }) };
}
const MP_HIDDEN_TABS: PersonTabId[] = ["questions"];

/**
 * What every tab of a person's record shares (Figma 13 to 14e, and 15's one page): the In charge here ladder, the
 * header with the sky and Share, and the tabs (none for a local body office). The tab's own content goes below and
 * sets its own distance from the tabs.
 * Contact details are left out while the API has none (Figma read-me: an empty slot is never rendered).
 */
export function PersonShell({ lang, person, active, children }: PersonShellProps) {
  const isMp = person.level === "mp";
  const isLocal = isLocalOffice(person.level);
  const name = pick(person.name, lang) ?? "";
  return (
    <div className="mx-auto flex max-w-page flex-col px-5 pt-6 desk:box-content desk:px-25 desk:pt-15">
      {isMp && (
        // Figma 14 only: the MP page opens from a Lok Sabha seat. The district is left out: the API gives a Lok Sabha
        // seat no district (one seat can span two).
        <PageCrumbs
          lang={lang}
          className="mb-6"
          crumbs={[
            { label: t(lang, "place.kerala"), href: localePath(lang, "/") },
            {
              label: t(lang, "person.lok_sabha_crumb", { seat: pick(person.seat.name, lang) ?? "" }),
              href: person.seat.slug ? localePath(lang, `/place/${person.seat.slug}`) : undefined,
            },
            { label: name },
          ]}
        />
      )}
      {isLocal && (
        // Figma 15 to 15c: Kerala › Ernakulam › the assembly seat (when the local body lies in one) › the local body ›
        // the person's own ward (a head is elected from a ward too, and this is that ward's only link: issue #66).
        <PageCrumbs
          lang={lang}
          className="mb-6"
          crumbs={placeTrail(lang, name, [
            ...(person.mla?.seat.slug ? [{ name: localize(person.mla.seat.name), href: routes.place(person.mla.seat.slug) }] : []),
            ...(person.seat.slug ? [{ name: localize(person.seat.name), href: routes.place(person.seat.slug) }] : []),
            ...(person.seat.slug && person.ward !== null
              ? [{ name: wardName(person.ward), href: routes.ward(wardSlug(person.seat.slug, person.ward)) }]
              : []),
          ])}
        />
      )}
      <InChargeLadder lang={lang} person={person} />
      <div className="mt-8 flex flex-col gap-6 desk:mt-14 desk:flex-row desk:items-start desk:justify-between">
        <PersonHeader lang={lang} person={person} />
        <div className="flex flex-col gap-5 desk:flex-row desk:items-end desk:gap-4">
          <PersonSky />
          <ShareButton
            lang={lang}
            title={`${name} · ${t(lang, "site.name")}`}
            className="self-start desk:self-end"
          />
        </div>
      </div>
      {/* A local body office's page is one page (Figma 15 to 15c): no tabs. */}
      {!isLocal && (
        <PersonTabs
          lang={lang}
          office={person.level}
          slug={person.slug}
          active={active}
          counts={{
            manifesto: person.promiseCount || undefined,
            projects: person.projectCount ?? undefined,
            sources: person.sourceCount || undefined,
          }}
          omit={isMp ? MP_HIDDEN_TABS : undefined}
          className="mt-10 desk:mt-24"
        />
      )}
      {children}
      {/* What changed (#114); Report an error, and the right of reply (§25): the person or their office answers what the
          page says. The last two are hidden while the reader features are off. */}
      <footer className="mt-14 flex flex-col gap-3 border-t-2 border-dashed border-line pt-6">
        <ChangesLink lang={lang} id={person.id} className="text-note font-bold" />
        <ReaderLinks lang={lang} recordId={person.id} />
        <FeedbackLink lang={lang} type="right_of_reply" targetId={person.id} />
      </footer>
    </div>
  );
}
