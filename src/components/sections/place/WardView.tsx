import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { placeCopy, type Ward } from "@/data/places";
import type { Crumb } from "@/components/navigation/Breadcrumb";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { PlaceHero } from "@/components/sections/place/PlaceHero";
import { Block } from "@/components/ui/Block";
import { PersonRow } from "@/components/ui/PersonRow";

/**
 * B – Places → 07 Ward.
 * Desktop (≥1024): Figma 194:8273 (EN) / 194:8544 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:8418 (EN) / 194:8689 (ML) — Main px 16, pt 16, pb 32, gap 20.
 */
export function WardView({ lang, ward }: { lang: Lang; ward: Ward }) {
  const trail: Crumb[] = [
    { label: placeCopy.crumbs.kerala, href: routes.browse() },
    { label: placeCopy.crumbs.district, href: routes.browse() },
    ...ward.parents.map((p) => ({ label: p.name, href: p.href })),
    { label: ward.name },
  ];

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={ward.name[lang]} />
      {/* Four pills need 1319 px (EN) / ~1448 px (ML) on one row: row from 1440 (ML runs ~8 px into the margin there, as in Figma) */}
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={ward.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
        rowFrom="wide"
      />
      {/* Figma: Kerala and Ernakulam open 03 (go:03), Kalamassery 04 (go:04), the municipality 05 (go:05) */}
      <Breadcrumb lang={lang} withHome={false} trail={trail} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Slot · Place — plain header card (no photo) */}
        <PlaceHero eyebrow={ward.header.eyebrow[lang]} title={ward.name[lang]} summary={ward.header.summary[lang]} />

        {/* Slot · People in charge — intro line, then the four representatives (top-aligned, uneven heights as in Figma).
            Phone: stacked. 1440: four across (258.5 px each). 1024–1439 (no frame): 2 × 2, as four across leaves ~40 px for text at 1024. */}
        <Block title={ward.peopleTitle[lang]}>
          <p className="t-body w-full text-body">{ward.peopleIntro[lang]}</p>
          <div className="grid w-full grid-cols-1 items-start gap-3 desktop:grid-cols-2 min-[1440px]:grid-cols-4">
            {ward.people.map((p, i) => (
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
                className="w-full min-w-0"
              />
            ))}
          </div>
        </Block>
      </main>
    </>
  );
}
