import { otherLang, t } from "@/lib/i18n";
import { placeCopy } from "@/data/places";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { ChangesLink } from "@/components/sections/changes/ChangesLink";
import { SaveAreaButton } from "@/components/my-area";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { InCharge } from "./InCharge";
import { LinkRow, LinkRows } from "./LinkRows";
import { MiniHero } from "./MiniHero";
import { PersonRow } from "./PersonRow";
import { PlaceCrumbs } from "./PlaceCrumbs";
import { PlaceFootnote } from "./PlaceFootnote";
import { PlaceSection } from "@/components/cards/PlaceSection";
import { PlaceTitle } from "./PlaceTitle";
import { RipeningCard } from "./RipeningCard";
import { SceneHero } from "./SceneHero";
import { TermPill } from "./TermPill";
import type { AssemblyPageProps } from "./places.types";
import { PILOT_DISTRICT } from "@/lib/district";
import { pilotLink, placeTrail, termMenu } from "./trail";

const wrap = "mx-auto box-content px-5 desk:px-4";

/**
 * Desktop and Phone · 05 · Assembly seat (Figma 595:52691, 595:53195): the palm hero, the seat's chain, its local
 * bodies and who represents it. A seat whose local bodies are not loaded yet shows 11 (Paravur, 595:66283):
 * the boxed hero and a "Still ripening" card where the local bodies would be.
 */
export function AssemblyPage({ lang, place, election }: AssemblyPageProps) {
  const name = place.name[lang];
  const menu = termMenu(lang, "assembly", place.slug, election);
  // 05p: an earlier term's MLA(s), with that term on the role line and the swapped (white) avatar.
  const inTerm = t(lang, "placePage.mlaInTerm", { term: menu.pill.term.replace(" · ", ", ") });
  const people = (
    <PlaceSection tone="panel" title={place.peopleTitle[lang]}>
      <div className="flex flex-col gap-2.5">
        {place.people.map((person) => (
          <PersonRow
            key={person.href}
            lang={lang}
            person={election ? { ...person, role: { ...person.role, [lang]: inTerm } } : person}
            former={!!election}
          />
        ))}
        {election && (
          <p className="mt-0.5 text-note text-muted-foreground">
            {t(lang, "placePage.showingTerm", { term: t(lang, `term.${menu.chosen}.short`) })}
          </p>
        )}
      </div>
    </PlaceSection>
  );
  const side = (
    <div className="flex shrink-0 flex-col gap-4 desk:w-95">
      {people}
      {place.projects && <LinkRow lang={lang} row={place.projects} />}
      <LinkRow lang={lang} row={place.results} />
    </div>
  );

  if (place.localBodies.length === 0) {
    return (
      <div className={cn(wrap, "max-w-page pt-6 desk:pt-12")}>
        <MiniHero lang={lang} />
        <PlaceCrumbs lang={lang} trail={placeTrail(lang, name)} className="mt-4.75" />
        <PlaceTitle lang={lang} eyebrow={place.hero.eyebrow[lang]} title={name} titleAwaiting={place.nameAwaiting} summary={place.hero.summary[lang]} />
        <TermPill lang={lang} {...menu.pill} className="mt-5" />
        <SaveAreaButton lang={lang} area={{ path: routes.place(place.slug), name: place.name }} className="mt-4" />
        <div className="mt-6 flex flex-col gap-6 desk:flex-row desk:items-start desk:justify-between">
          <RipeningCard
            lang={lang}
            body={t(lang, "placePage.notAdded", { what: place.localBodiesTitle[lang] })}
            link={pilotLink(lang)}
            className="min-w-0 flex-1"
          />
          {side}
        </div>
        <PlaceFootnote lang={lang} changesId={place.id} />
      </div>
    );
  }

  const lead = place.hero.facts.length > 0 ? place.hero.facts.map((fact) => fact[lang]).join(" · ") : place.hero.summary[lang];

  return (
    <>
      <SceneHero art="palm" label={t(lang, "placePage.palm.label")} />
      <section aria-labelledby="place-name" className={cn(wrap, "max-w-band pt-5 desk:pt-6.5")}>
        <p className="text-chip text-emphasis">
          {t(lang, `district.${PILOT_DISTRICT}.name`)} › {place.hero.eyebrow[lang]}
        </p>
        <h1 id="place-name" className="flex flex-wrap items-center gap-x-4 text-district-title-phone wrap-anywhere desk:-mt-3 desk:text-district-title">
          {name}
          {place.nameAwaiting && <VerifyMark lang={lang} />}
        </h1>
        {/* The name in the other language; the API sometimes has only one, then it is not repeated. */}
        {place.name[otherLang(lang)] !== name && (
          <p lang={otherLang(lang)} className="text-place-ml-phone text-emphasis desk:-mt-2 desk:text-place-ml">
            {place.name[otherLang(lang)]}
          </p>
        )}
        <p className="mt-2 text-district-caption text-muted-foreground">
          {t(lang, "placePage.palm.caption")} · <b className="font-bold text-foreground">{t(lang, "placePage.palm.hint")}</b>
        </p>
        <p className="mt-5 text-lead text-copy">{lead}</p>
        <InCharge lang={lang} rungs={place.chain} className="mt-2" />
      </section>
      <div className={cn(wrap, "mt-10 max-w-page desk:mt-18")}>
        <TermPill lang={lang} {...menu.pill} />
        <SaveAreaButton lang={lang} area={{ path: routes.place(place.slug), name: place.name }} className="mt-4" />
        <div className="mt-6 flex flex-col gap-6 desk:mt-8 desk:flex-row desk:items-start">
          <PlaceSection
            tone="panel"
            id={placeCopy.localBodiesAnchor}
            title={place.localBodiesTitle[lang]}
            glyph={{ name: "pookalam", size: 50 }}
            className="flex-1"
          >
            <LinkRows lang={lang} rows={place.localBodies} />
          </PlaceSection>
          {side}
        </div>
        <ChangesLink lang={lang} id={place.id} className="mt-8 block text-note font-bold" />
      </div>
    </>
  );
}
