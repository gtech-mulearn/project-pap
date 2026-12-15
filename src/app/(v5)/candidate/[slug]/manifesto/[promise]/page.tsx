import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { placeCopy } from "@/data/places";
import { getPromise, manifestoChain, manifestoCopy } from "@/data/manifestos";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { RecordCard } from "@/components/ui/RecordCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkCard } from "@/components/ui/WorkCard";

type PromisePageProps = { params: Promise<{ slug: string; promise: string }> };

export async function generateMetadata({ params }: PromisePageProps): Promise<Metadata> {
  const [{ slug, promise }, lang] = await Promise.all([params, getLang()]);
  const entry = getPromise(slug, promise);
  return entry ? { title: `${entry.promise.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * D – Manifestos → 15 Promise, route /candidate/[slug]/manifesto/[promise] (only "piped-drinking-water" has data).
 * Desktop (≥1024): Figma 194:11687 (EN) / 194:11902 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:11808 (EN) / 194:12015 (ML) — Main px 16, pt 16, pb 32, gap 20.
 */
export default async function PromisePage({ params }: PromisePageProps) {
  const [{ slug, promise: promiseSlug }, lang] = await Promise.all([params, getLang()]);
  const entry = getPromise(slug, promiseSlug);
  if (!entry) notFound();
  const { manifesto, promise } = entry;
  const statusLabel = manifestoCopy.statusLabels[promise.status][lang];

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={manifestoCopy.phoneTitle.promise[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={manifestoChain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
      />
      {/* Figma: … › [MLA name] (go:08) › Manifesto (go:14) › current */}
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[
          { label: placeCopy.crumbs.kerala, href: routes.browse() },
          { label: placeCopy.crumbs.district, href: routes.browse() },
          ...manifesto.parents.map((p) => ({ label: p.name, href: p.href })),
          { label: manifestoCopy.crumb, href: routes.manifesto(manifesto.person) },
          { label: promise.crumb },
        ]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title with the promise's status */}
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{promise.topic[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{promise.title[lang]}</h1>
          <p className="t-body w-full text-body">{promise.source[lang]}</p>
          <StatusBadge status={promise.status} label={statusLabel} />
        </div>

        <Block title={promise.recordsTitle[lang]}>
          {promise.records.map((r) => (
            <RecordCard
              key={r.id}
              href={routes.record(r.id)}
              kind={r.kind[lang]}
              title={r.title[lang]}
              issuer={r.issuer[lang]}
              recordId={r.recordId}
              viewLabel={manifestoCopy.viewRecord[lang]}
            />
          ))}
          <p className="t-caption w-full text-muted-foreground">{promise.recordsNote[lang]}</p>
        </Block>

        <Block title={promise.projectTitle[lang]}>
          <WorkCard
            href={promise.project.href}
            photo={promise.project.photo}
            status={promise.project.status}
            statusLabel={manifestoCopy.statusLabels[promise.project.status][lang]}
            title={promise.project.title[lang]}
            caption={promise.project.caption[lang]}
          />
        </Block>
      </main>
    </>
  );
}
