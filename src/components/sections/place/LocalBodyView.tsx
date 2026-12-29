import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { liveCopy } from "@/data/live-copy";
import { placeCopy, type LocalBodyPlace } from "@/data/places";
import type { Crumb } from "@/components/navigation/Breadcrumb";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { PlaceHero } from "@/components/sections/place/PlaceHero";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { MoneyRow } from "@/components/ui/MoneyRow";
import { PersonRow } from "@/components/ui/PersonRow";

/**
 * B – Places → urban local body screens:
 * - 05 Municipality — Figma 194:7307 (EN) / 194:7586 (ML) desktop, 194:7456 / 194:7735 phone.
 * - 06 Corporation — Figma 194:7865 (EN) / 194:8070 (ML) desktop, 194:7978 / 194:8181 phone.
 * Desktop (≥1024): Main px 160, pt 28, pb 64, gap 32. Phone (<1024): Main px 16, pt 16, pb 32, gap 20.
 * 06 has no assembly-constituency crumb, no Wards block and no funds Head link.
 */
export function LocalBodyView({ lang, place }: { lang: Lang; place: LocalBodyPlace }) {
  const trail: Crumb[] = [
    { label: placeCopy.crumbs.kerala, href: routes.browse() },
    { label: placeCopy.crumbs.district, href: routes.browse() },
    ...(place.parent ? [{ label: place.parent.name, href: place.parent.href }] : []),
    { label: place.name },
  ];

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={place.name[lang]} />
      {/* One row needs 1298 px (EN) / 1429 px (ML) with four pills (05): row from 1440. Three pills (06) fit from 1280, as on 04. */}
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={place.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
        rowFrom={place.chain.length > 3 ? "wide" : "xl"}
      />
      {/* Figma: Kerala and Ernakulam open 03 (go:03); 05's Kalamassery opens 04 (go:04) */}
      <Breadcrumb lang={lang} withHome={false} trail={trail} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Slot · Place — plain header card (no photo) */}
        <PlaceHero eyebrow={place.header.eyebrow[lang]} title={place.name[lang]} summary={place.header.summary[lang]} />

        {/* Slot · People in charge — one full-width person row and a caption */}
        <Block title={place.peopleTitle[lang]}>
          <div className="flex w-full flex-col items-start gap-3">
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
                className="w-full"
              />
            ))}
            {place.people.length === 0 && <p className="t-body w-full text-body">{liveCopy.noPeople[lang]}</p>}
          </div>
          <p className="t-caption w-full text-muted-foreground">{place.peopleNote[lang]}</p>
        </Block>

        {/* Slot · Places inside (05) — desktop: two 520 px columns, as on 03/04. Anchor of the chain's wards pill. */}
        {place.wards && (
          <Block title={place.wards.title[lang]} id={placeCopy.wardsAnchor} className="scroll-mt-4">
            <div className="grid w-full grid-cols-1 items-start gap-3 desktop:grid-cols-[repeat(2,minmax(0,520px))]">
              {place.wards.rows.map((w) => (
                <ListRow key={w.id} href={w.href} icon={w.icon} title={w.title[lang]} caption={w.caption[lang]} />
              ))}
            </div>
          </Block>
        )}

        {/* Slot · Funds and debt */}
        <Block
          title={place.funds.title[lang]}
          action={place.funds.link && { label: place.funds.link.label[lang], href: place.funds.link.href }}
        >
          {place.funds.rows.map((r) => (
            <MoneyRow
              key={r.id}
              label={r.label[lang]}
              value={r.value[lang]}
              verifyLabel={r.awaitingVerification ? placeCopy.awaitingVerification[lang] : undefined}
            />
          ))}
        </Block>
      </main>
    </>
  );
}
