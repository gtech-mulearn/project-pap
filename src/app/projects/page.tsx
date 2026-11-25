import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { placeCopy } from "@/data/places";
import { getProjectsIn, projectChain, projectCopy, projectParents, type ProjectSummary } from "@/data/projects";
import type { Lang } from "@/lib/i18n";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { ProjectRow } from "@/components/ui/ProjectRow";
import { Tabs } from "@/components/ui/Tabs";

type ProjectsPageProps = { searchParams: Promise<{ place?: string | string[] }> };

const placeParam = (p: string | string[] | undefined) => (Array.isArray(p) ? p[0] : p);

export async function generateMetadata({ searchParams }: ProjectsPageProps): Promise<Metadata> {
  const [{ place }, lang] = await Promise.all([searchParams, getLang()]);
  const list = getProjectsIn(placeParam(place));
  return list ? { title: `${list.title[lang]} · ${site.name[lang]}` } : {};
}

/** One tab's list: desktop project rows (Dot badge), phone List rows (status as Label/Caps, works tile, chevron). */
function ProjectList({ projects, lang }: { projects: ProjectSummary[]; lang: Lang }) {
  const status = (p: ProjectSummary) => projectCopy.statusLabels[p.status][lang];
  return (
    <Block>
      <div className="hidden w-full flex-col items-start gap-3 desktop:flex">
        {projects.map((p) => (
          <ProjectRow
            key={p.slug}
            href={routes.project(p.slug)}
            title={p.title[lang]}
            caption={p.caption[lang]}
            status={p.status}
            statusLabel={status(p)}
          />
        ))}
      </div>
      <div className="flex w-full flex-col items-start gap-3 desktop:hidden">
        {projects.map((p) => (
          <ListRow
            key={p.slug}
            href={routes.project(p.slug)}
            icon="works"
            label={status(p)}
            title={p.title[lang]}
            caption={p.caption[lang]}
          />
        ))}
      </div>
    </Block>
  );
}

/**
 * E – Projects → 16 Projects, route /projects?place=… (go:16; only Kalamassery has data).
 * Desktop (≥1024): Figma 194:12109 (EN) / 194:12358 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:12238 (EN) / 194:12485 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * The fund tabs filter the drawn rows in place ("All", then MLA fund and MP fund rows only).
 */
export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const [{ place }, lang] = await Promise.all([searchParams, getLang()]);
  const list = getProjectsIn(placeParam(place));
  if (!list) notFound();

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={projectCopy.phoneTitle.projects[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={projectChain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
      />
      {/* Figma: Kerala and Ernakulam → 03 (go:03), Kalamassery → 04 (go:04), Projects = current */}
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[
          { label: placeCopy.crumbs.kerala, href: routes.browse },
          { label: placeCopy.crumbs.district, href: routes.browse },
          ...projectParents.map((p) => ({ label: p.name, href: p.href })),
          { label: projectCopy.crumb },
        ]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{list.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{list.title[lang]}</h1>
          <p className="t-body w-full text-body">{list.intro[lang]}</p>
        </div>

        <Tabs
          label={projectCopy.tabsLabel[lang]}
          panelClassName="w-full"
          tabs={list.tabs.map((t) => ({
            label: t.label[lang],
            panel: <ProjectList lang={lang} projects={t.source ? list.projects.filter((p) => p.source === t.source) : list.projects} />,
          }))}
        />
      </main>
    </>
  );
}
