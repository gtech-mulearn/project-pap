import type { Metadata } from "next";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { assemblyConstituencies, browseCopy, corporation, glanceStats, lokSabha } from "@/data/browse";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { StatTile } from "@/components/ui/StatTile";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: `${browseCopy.pageName[lang]} · ${site.name[lang]}` };
}

/**
 * B – Places → 03 Browse by place, route /browse (Ernakulam district).
 * Desktop (≥1024): Figma 194:5659 (EN) / 194:6014 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:5846 (EN) / 194:6201 (ML) — Main px 16, pt 16, pb 32, gap 20.
 */
export default async function BrowsePage() {
  const lang = await getLang();

  return (
    <>
      <SiteHeader lang={lang} variant="page" current="browse" phoneTitle={browseCopy.phoneTitle[lang]} />
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[{ label: browseCopy.crumbs.kerala, href: routes.home }, { label: browseCopy.crumbs.district }]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{browseCopy.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{browseCopy.title[lang]}</h1>
          <p className="t-body w-full text-body">{browseCopy.intro[lang]}</p>
        </div>

        {/* Slot · At a glance — phone: tiles wrap two per row (156 px in the 390 frame).
            Desktop ≥1280: four in a row (1440 frame). 1024–1279 (no frame): 2 × 2, as four tiles break words there. */}
        <Block title={browseCopy.blocks.glance[lang]}>
          <div className="flex w-full flex-wrap content-start items-start gap-3 xl:flex-nowrap">
            {glanceStats.map((s) => (
              <StatTile
                key={s.id}
                icon={s.icon}
                label={s.label[lang]}
                value={s.value[lang]}
                caption={s.caption[lang]}
                className="w-[calc(50%-6px)] max-w-[156px] shrink-0 desktop:max-w-none xl:w-auto xl:min-w-px xl:flex-1 xl:shrink"
              />
            ))}
          </div>
        </Block>

        <Block title={browseCopy.blocks.lokSabha[lang]}>
          <div className="flex w-full flex-col items-start gap-3">
            <ListRow href={lokSabha.href} icon={lokSabha.icon} title={lokSabha.title[lang]} caption={lokSabha.caption[lang]} />
          </div>
        </Block>

        {/* Desktop: two 520 px columns (Figma wraps fixed 520 px rows); they narrow below 1440 */}
        <Block title={browseCopy.blocks.assembly[lang]}>
          <div className="grid w-full grid-cols-1 items-start gap-3 desktop:grid-cols-[repeat(2,minmax(0,520px))]">
            {assemblyConstituencies.map((p) => (
              <ListRow key={p.id} href={p.href} icon={p.icon} title={p.title[lang]} caption={p.caption[lang]} />
            ))}
          </div>
        </Block>

        <Block title={browseCopy.blocks.corporation[lang]}>
          <div className="flex w-full flex-col items-start gap-3">
            <ListRow
              href={corporation.href}
              icon={corporation.icon}
              title={corporation.title[lang]}
              caption={corporation.caption[lang]}
            />
          </div>
        </Block>
      </main>
    </>
  );
}
