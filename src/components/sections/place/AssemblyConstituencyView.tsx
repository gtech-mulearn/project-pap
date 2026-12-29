import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { liveCopy } from "@/data/live-copy";
import { placeCopy, type AssemblyConstituency, type LokSabhaPlace } from "@/data/places";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { PlaceHero } from "@/components/sections/place/PlaceHero";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PersonRow } from "@/components/ui/PersonRow";

/**
 * B – Places → 04 Assembly constituency.
 * Desktop (≥1024): Figma 194:6369 (EN) / 194:6838 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:6613 (EN) / 194:7082 (ML) — Main px 16, pt 16, pb 32, gap 20.
 */
export function AssemblyConstituencyView({
  lang,
  place,
  withPhoto = true,
}: {
  lang: Lang;
  /** An assembly constituency, or a Lok Sabha constituency (which may carry election `notices`). */
  place: AssemblyConstituency | LokSabhaPlace;
  /** Developer guide: "Place hero: photo only for an assembly constituency". false → PlaceHero's plain card. */
  withPhoto?: boolean;
}) {
  // Election notes: Lok Sabha pages only, with a past election chosen on 03
  const notices = "notices" in place ? place.notices : undefined;
  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={place.name[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={place.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
      />
      {/* Figma: both Kerala and Ernakulam open 03 Browse by place (go:03) */}
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[
          { label: placeCopy.crumbs.kerala, href: routes.browse() },
          { label: placeCopy.crumbs.district, href: routes.browse() },
          { label: place.name },
        ]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Lok Sabha page with a past election chosen on 03 (not in Figma): about the chain's MP, just above */}
        {notices?.chain && <ElectionNotice>{notices.chain[lang]}</ElectionNotice>}
        <PlaceHero
          eyebrow={place.hero.eyebrow[lang]}
          title={place.name[lang]}
          summary={place.hero.summary[lang]}
          facts={place.hero.facts.map((f) => f[lang])}
          photo={
            withPhoto
              ? { src: placeCopy.photo.src, alt: placeCopy.photo.alt[lang], credit: placeCopy.photo.credit[lang] }
              : undefined
          }
        />

        {/* Slot · People in charge — side by side on desktop, stacked on phone */}
        <Block title={place.peopleTitle[lang]}>
          {notices?.people && <ElectionNotice>{notices.people[lang]}</ElectionNotice>}
          <div className="flex w-full flex-col items-start gap-3 desktop:flex-row">
            {place.people.map((p, i) => (
              <PersonRow
                lang={lang}
                key={`${i}-${p.href}`}
                href={p.href}
                initials={p.initials}
                photo={p.photo}
                party={p.party}
                label={p.label[lang]}
                name={p.name[lang]}
                role={p.role[lang]}
                className="w-full desktop:w-auto desktop:min-w-px desktop:flex-1"
              />
            ))}
            {place.people.length === 0 && <p className="t-body w-full text-body">{liveCopy.noPeople[lang]}</p>}
          </div>
        </Block>

        {/* Slot · Places inside — desktop: two 520 px columns (narrow below 1440), as on 03 */}
        {/* Anchor target of the chain's "6 local bodies" pill; lands 16 px below the viewport top */}
        <Block title={place.localBodiesTitle[lang]} id={placeCopy.localBodiesAnchor} className="scroll-mt-4">
          {notices?.localBodies && <ElectionNotice>{notices.localBodies[lang]}</ElectionNotice>}
          <div className="grid w-full grid-cols-1 items-start gap-3 desktop:grid-cols-[repeat(2,minmax(0,520px))]">
            {place.localBodies.map((b) => (
              <ListRow key={b.id} href={b.href} icon={b.icon} title={b.title[lang]} caption={b.caption[lang]} />
            ))}
            {place.localBodies.length === 0 && <p className="t-body w-full text-body">{liveCopy.notAddedYet[lang]}</p>}
          </div>
        </Block>

        {/* Slot · Projects link — Head hidden in Figma */}
        {place.projects && (
          <Block>
            <ListRow
              href={place.projects.href}
              icon={place.projects.icon}
              title={place.projects.title[lang]}
              caption={place.projects.caption[lang]}
            />
          </Block>
        )}
      </main>
    </>
  );
}

/** A note on a section whose data is from the election chosen on 03 (shadcn Alert, variant "info", as on /browse). */
function ElectionNotice({ children }: { children: string }) {
  return (
    <Alert variant="info" role="status">
      <AlertDescription className="t-caption">{children}</AlertDescription>
    </Alert>
  );
}
