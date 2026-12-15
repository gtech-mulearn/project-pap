import { PersonSky } from "@/components/art";
import { PageCrumbs, PersonTabs, ShareButton } from "@/components/navigation";
import type { PersonTabId } from "@/components/navigation";
import { InChargeLadder, PersonHeader } from "@/components/people";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import type { PersonShellProps } from "./people.types";

/**
 * An MP has no Niyamasabha tab. Funds is hidden too until its MP page (14d) is built: today's version describes MLA
 * funds.
 */
const MP_HIDDEN_TABS: PersonTabId[] = ["funds", "questions"];

/**
 * What every tab of a person's record shares (Figma 13 to 13f): the In charge here ladder, the header with the sky
 * and Share, and the tabs. The tab's own content goes below and sets its own distance from the tabs.
 * Contact details are left out while the API has none (Figma read-me: an empty slot is never rendered).
 */
export function PersonShell({ lang, person, active, children }: PersonShellProps) {
  const isMp = person.level === "mp";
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
              href: person.seat.slug ? `/places/${person.seat.slug}` : undefined,
            },
            { label: name },
          ]}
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
      {children}
    </div>
  );
}
