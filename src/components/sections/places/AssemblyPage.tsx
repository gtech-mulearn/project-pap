import { t } from "@/lib/i18n";
import { placeCopy } from "@/data/places";
import { routes } from "@/lib/routes";
import { LinkRow, LinkRows } from "./LinkRows";
import { PersonRow } from "./PersonRow";
import { PlaceFootnote } from "./PlaceFootnote";
import { PlaceSection } from "@/components/cards/PlaceSection";
import { PlaceHeader } from "./PlaceHeader";
import { RipeningCard } from "./RipeningCard";
import type { AssemblyPageProps } from "./places.types";
import { districtLink, placeTrail, termMenu } from "./trail";

/**
 * Desktop and Phone · 05 · Assembly seat (Figma 595:52691, 595:53195): who represents the seat and its local
 * bodies. A seat whose local bodies are not loaded yet shows 11 (Paravur, 595:66283):
 * a "Still ripening" card where the local bodies would be.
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
        {place.missing && <p className="text-note text-muted-foreground">{place.missing[lang]}</p>}
        {election && (
          <p className="mt-0.5 text-note text-muted-foreground">
            {t(lang, "placePage.showingTerm", { term: t(lang, `term.${menu.chosen}.short`) })}
          </p>
        )}
      </div>
    </PlaceSection>
  );
  const lead = place.hero.facts.length > 0 ? place.hero.facts.map((fact) => fact[lang]).join(" · ") : place.hero.summary[lang];

  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <PlaceHeader
        lang={lang}
        art="palm"
        trail={placeTrail(lang, name, place.district)}
        eyebrow={place.hero.eyebrow[lang]}
        title={name}
        titleAwaiting={place.nameAwaiting}
        summary={lead}
        term={menu.pill}
        area={{ path: routes.place(place.slug), name: place.name }}
      />
      {/* First on a phone, on the right on a desktop (Figma 05): who represents the seat comes before its local bodies. */}
      <div className="mt-6 flex flex-col gap-6 desk:flex-row-reverse desk:items-start desk:justify-between">
        <div className="flex shrink-0 flex-col gap-4 desk:w-95">
          {people}
          {place.projects && <LinkRow lang={lang} row={place.projects} />}
          <LinkRow lang={lang} row={place.results} />
        </div>
        {place.localBodies.length === 0 ? (
          <RipeningCard
            lang={lang}
            body={t(lang, "placePage.notAdded", { what: place.localBodiesTitle[lang] })}
            link={districtLink(lang, place.district)}
            className="min-w-0 flex-1"
          />
        ) : (
          <PlaceSection
            tone="panel"
            id={placeCopy.localBodiesAnchor}
            title={place.localBodiesTitle[lang]}
            glyph={{ name: "pookalam", size: 50 }}
            className="flex-1"
          >
            <LinkRows lang={lang} rows={place.localBodies} />
          </PlaceSection>
        )}
      </div>
      <PlaceFootnote lang={lang} changesId={place.id} />
    </div>
  );
}
