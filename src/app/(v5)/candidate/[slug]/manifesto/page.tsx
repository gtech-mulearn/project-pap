import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { placeCopy } from "@/data/places";
import { getManifesto, manifestoChain, manifestoCopy } from "@/data/manifestos";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { PromiseRow } from "@/components/ui/PromiseRow";
import { StatusSplit } from "@/components/ui/StatusSplit";
import { Tabs } from "@/components/shared/Tabs";

type ManifestoPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ManifestoPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const manifesto = getManifesto(slug);
  return manifesto ? { title: `${manifesto.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * D – Manifestos → 14 Manifesto, route /candidate/[slug]/manifesto (only the MLA, /candidate/mla, has data).
 * Desktop (≥1024): Figma 194:14575 (EN) / 194:14836 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:14715 (EN) / 194:14976 (ML) — Main px 16, pt 16, pb 32, gap 20.
 */
export default async function ManifestoPage({ params }: ManifestoPageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const manifesto = getManifesto(slug);
  if (!manifesto) notFound();

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={manifestoCopy.phoneTitle.manifesto[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={manifestoChain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
      />
      {/* Figma: Kerala and Ernakulam → 03 (go:03), Kalamassery → 04 (go:04), [MLA name] → 08 (go:08) */}
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[
          { label: placeCopy.crumbs.kerala, href: routes.browse() },
          { label: placeCopy.crumbs.district, href: routes.browse() },
          ...manifesto.parents.map((p) => ({ label: p.name, href: p.href })),
          { label: manifestoCopy.crumb },
        ]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{manifesto.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{manifesto.title[lang]}</h1>
          <p className="t-body w-full text-body">{manifesto.intro[lang]}</p>
        </div>

        {/* Year tabs: each panel holds that year's summary and promises (2021 is sample data, see manifestos.ts) */}
        <Tabs
          label={manifesto.tabsLabel[lang]}
          defaultIndex={Math.max(0, manifesto.years.findIndex((y) => y.current))}
          panelClassName="flex w-full flex-col items-start gap-5 desktop:gap-8"
          tabs={manifesto.years.map((y) => ({
            label: y.label[lang],
            panel: (
              <>
                {/* Summary: status split and legend */}
                <Block title={y.summary.title[lang]}>
                  <StatusSplit
                    segments={y.summary.counts.map((c) => ({ ...c, label: manifestoCopy.statusLabels[c.status][lang] }))}
                  />
                  <p className="t-caption w-full text-muted-foreground">{y.summary.note[lang]}</p>
                </Block>

                {/* Promises — "All 40 ›" has no target in Figma: plain text */}
                <Block title={manifesto.promisesTitle[lang]} action={{ label: y.promisesAll[lang] }}>
                  <div className="flex w-full flex-col items-start gap-3">
                    {y.promises.map((p) => (
                      <PromiseRow
                        key={p.slug}
                        href={routes.promise(manifesto.person, p.slug)}
                        topic={p.topic[lang]}
                        status={p.status}
                        statusLabel={manifestoCopy.statusLabels[p.status][lang]}
                        title={p.title[lang]}
                        evidence={p.evidence[lang]}
                        verifyLabel={p.awaitingVerification ? manifestoCopy.awaitingVerification[lang] : undefined}
                      />
                    ))}
                  </div>
                </Block>
              </>
            ),
          }))}
        />
      </main>
    </>
  );
}
