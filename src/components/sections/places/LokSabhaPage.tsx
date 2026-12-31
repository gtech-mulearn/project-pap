import { placeCopy } from "@/data/places";
import { SaveAreaButton } from "@/components/my-area";
import { routes } from "@/lib/routes";
import { t } from "@/lib/i18n";
import { Glyph } from "@/components/art/Glyph";
import { InCharge } from "./InCharge";
import { LinkRow, LinkRows } from "./LinkRows";
import { MiniHero } from "./MiniHero";
import { PersonRow } from "./PersonRow";
import { PlaceCrumbs } from "./PlaceCrumbs";
import { PlaceFootnote } from "./PlaceFootnote";
import { PlaceSection } from "@/components/cards/PlaceSection";
import { PlaceTitle } from "./PlaceTitle";
import { TermPill } from "./TermPill";
import type { LokSabhaPageProps } from "./places.types";
import { heroArt, placeTrail, termMenu } from "./trail";

/**
 * Desktop and Phone · 06 · Lok Sabha (Figma 595:54712, 595:55206): the boxed hero, the MP and the seat's MLAs,
 * its assembly constituencies, who represents it and the MP fund works.
 */
export function LokSabhaPage({ lang, place, election }: LokSabhaPageProps) {
  // Figma 06 names the seat "Ernakulam Lok Sabha"; the API's name is the place's alone.
  const name = `${place.name[lang]} ${t(lang, "placePage.lokSabha")}`;

  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <MiniHero lang={lang} art={heroArt(place.district)} />
      <PlaceCrumbs lang={lang} trail={placeTrail(lang, name, place.district)} className="mt-4.75" />
      <PlaceTitle lang={lang} eyebrow={place.hero.eyebrow[lang]} title={name} titleAwaiting={place.nameAwaiting} summary={place.hero.summary[lang]}>
        {place.hero.facts.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {place.hero.facts.map((fact) => (
              <li key={fact.en} className="rounded-full border-2 border-border bg-secondary px-2.5 text-chip leading-6.5">
                {fact[lang]}
              </li>
            ))}
          </ul>
        )}
      </PlaceTitle>
      <TermPill lang={lang} {...termMenu(lang, "lokSabha", place.slug, election).pill} className="mt-5" />
      <SaveAreaButton lang={lang} area={{ path: routes.place(place.slug), name: { en: `${place.name.en} ${t("en", "placePage.lokSabha")}`, ml: `${place.name.ml} ${t("ml", "placePage.lokSabha")}` } }} className="mt-4" />
      <InCharge lang={lang} rungs={place.chain} className="mt-5" />
      <div className="mt-8 flex flex-col gap-6 desk:mt-6 desk:flex-row desk:items-start">
        <PlaceSection id={placeCopy.localBodiesAnchor} title={place.localBodiesTitle[lang]} className="flex-1 desk:pt-6">
          <div className="relative desk:mt-6">
            <Glyph name="maveli-walk" size={80} className="pointer-events-none absolute -top-18 right-2 max-desk:hidden" />
            <LinkRows lang={lang} rows={place.localBodies} />
          </div>
        </PlaceSection>
        <PlaceSection tone="panel" title={place.peopleTitle[lang]} className="shrink-0 desk:w-95">
          <div className="flex flex-col gap-2.5">
            {place.people.map((person) => (
              <PersonRow key={person.href} lang={lang} person={person} />
            ))}
          </div>
          {place.projects && (
            <>
              <h2 className="mt-2 text-section-title">{place.projects.title[lang]}</h2>
              <LinkRow lang={lang} row={place.projects} />
            </>
          )}
          <LinkRow lang={lang} row={place.results} className="mt-2.5" />
        </PlaceSection>
      </div>
      <PlaceFootnote lang={lang} changesId={place.id} />
    </div>
  );
}
