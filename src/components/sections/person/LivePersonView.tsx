import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { placeCopy } from "@/data/places";
import { liveCopy } from "@/data/live-copy";
import type { LivePerson } from "@/lib/api/adapters/person";
import type { Crumb } from "@/components/navigation/Breadcrumb";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { PersonHero } from "@/components/sections/person/PersonHero";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";

/**
 * C – Candidate profiles (T5 Person) for a person read from the PAP API (/candidate/pap-person:…).
 * Same frame as PersonView (chain, breadcrumb, Slot · Person, Blocks); only slots the API has data for are drawn:
 * no contact (the API never publishes it), no record tiles or activity (no endpoint yet). The Profile block says
 * whether the declaration has been added. Offices and elections are List rows, as on 02 and 04.
 */
export function LivePersonView({ lang, person }: { lang: Lang; person: LivePerson }) {
  const trail: Crumb[] = [
    { label: placeCopy.crumbs.kerala, href: routes.browse() },
    { label: placeCopy.crumbs.district, href: routes.browse() },
    ...person.parents.map((p) => ({ label: p.name, href: p.href })),
    { label: person.name },
  ];

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={person.name[lang]} />
      {person.chain.length > 0 && (
        <ChainOfRepresentation
          label={placeCopy.chainLabel[lang]}
          items={person.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
          rowFrom={person.chain.length > 3 ? "wide" : "xl"}
        />
      )}
      <Breadcrumb lang={lang} withHome={false} trail={trail} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <PersonHero
          lang={lang}
          initials={person.initials}
          photo={person.photo}
          photoLabels={{ open: liveCopy.person.viewPhoto(person.name)[lang], close: liveCopy.person.closePhoto[lang] }}
          party={person.party}
          eyebrow={person.eyebrow[lang]}
          name={person.name[lang]}
          role={person.role[lang]}
          term={person.term[lang]}
        />

        {person.offices.length > 0 && (
          <Block title={liveCopy.person.offices[lang]}>
            {/* Desktop: two columns; rows share the tallest box's height (auto-rows-fr + stretch), so offices side by side
                line up even when one caption wraps. Phone: one column, each box hugs its content. */}
            <div className="grid w-full grid-cols-1 gap-3 desktop:auto-rows-fr desktop:grid-cols-[repeat(2,minmax(0,520px))]">
              {person.offices.map((o) =>
                o.href ? (
                  <ListRow key={o.id} href={o.href} icon={o.icon} label={o.label[lang]} title={o.title[lang]} caption={o.caption[lang]} />
                ) : (
                  <p key={o.id} className="t-body w-full text-body">
                    {o.title[lang]} · {o.caption[lang]}
                  </p>
                ),
              )}
            </div>
          </Block>
        )}

        {person.elections.length > 0 && (
          <Block title={liveCopy.person.elections[lang]}>
            <div className="flex w-full flex-col items-start gap-3">
              {person.elections.map((e) =>
                e.href ? (
                  <ListRow key={e.id} href={e.href} icon="ballot" label={e.label[lang]} title={e.title[lang]} caption={e.caption[lang]} />
                ) : (
                  <p key={e.id} className="t-body w-full text-body">
                    {e.title[lang]} · {e.caption[lang]}
                  </p>
                ),
              )}
            </div>
          </Block>
        )}

        <Block title={liveCopy.person.profile[lang]}>
          <p className="t-body w-full text-body">{person.declaration[lang]}</p>
          {/* The person's V6 record pages (16 Full declaration, 17 Manifesto) */}
          {[
            { href: routes.personDeclaration(person.id), label: liveCopy.person.declarationLink },
            { href: routes.manifesto(person.id), label: liveCopy.person.manifestoLink },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="t-strong w-full text-label focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
            >
              {l.label[lang]}
            </Link>
          ))}
          {person.nameSource && (
            <Link
              href={routes.record(person.nameSource)}
              className="t-caption w-full text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
            >
              {liveCopy.person.nameSource[lang]}
            </Link>
          )}
        </Block>
      </main>
    </>
  );
}
