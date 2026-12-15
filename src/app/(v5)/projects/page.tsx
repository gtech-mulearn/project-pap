import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { placeCopy } from "@/data/places";
import { projectCopy } from "@/data/projects";
import { loadProjects, type LiveProjectRow, type LiveProjects } from "@/lib/api/adapters/projects";
import { ApiErrorState } from "@/components/api/ApiErrorState";
import type { Lang } from "@/lib/i18n";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { ProjectRow } from "@/components/ui/ProjectRow";
import { Tabs } from "@/components/shared/Tabs";

type ProjectsPageProps = { searchParams: Promise<{ place?: string | string[] }> };

const placeParam = (p: string | string[] | undefined) => (Array.isArray(p) ? p[0] : p);

export async function generateMetadata({ searchParams }: ProjectsPageProps): Promise<Metadata> {
  const [{ place }, lang] = await Promise.all([searchParams, getLang()]);
  const list = await loadProjects(placeParam(place)).catch(() => null);
  return list ? { title: `${list.title[lang]} · ${site.name[lang]}` } : {};
}

/** One tab's list: desktop project rows (Dot badge), phone List rows (status as Label/Caps, works tile, chevron). */
function ProjectList({ projects, lang }: { projects: LiveProjectRow[]; lang: Lang }) {
  const status = (p: LiveProjectRow) => p.statusLabel[lang];
  return (
    <Block>
      <div className="hidden w-full flex-col items-start gap-3 desktop:flex">
        {projects.map((p) => (
          <ProjectRow
            key={p.id}
            href={p.href}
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
            key={p.id}
            href={p.href}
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
 * The fund tabs filter the drawn rows in place ("All", then one tab per fund).
 * Works from GET /api/v1/works?place=… (lib/api/adapters/projects.ts): rows open the work's official order.
 * No works loaded for the place → the intro says so, and no list is drawn (an empty list is not "nothing built").
 */
export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const [{ place }, lang] = await Promise.all([searchParams, getLang()]);
  const slug = placeParam(place);
  let list: LiveProjects | null;
  try {
    list = await loadProjects(slug);
  } catch (error) {
    return <ApiErrorState lang={lang} error={error} retryHref={routes.projectsIn(slug ?? "")} />;
  }
  if (!list) notFound();

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={projectCopy.phoneTitle.projects[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={list.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
      />
      {/* Figma: Kerala and Ernakulam → 03 (go:03), Kalamassery → 04 (go:04), Projects = current */}
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[
          { label: placeCopy.crumbs.kerala, href: routes.browse() },
          { label: placeCopy.crumbs.district, href: routes.browse() },
          { label: list.name, href: list.placeHref },
          { label: projectCopy.crumb },
        ]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{list.name[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{list.title[lang]}</h1>
          <p className="t-body w-full text-body">{list.intro[lang]}</p>
        </div>

        {list.tabs.length > 0 && (
          <Tabs
            label={projectCopy.tabsLabel[lang]}
            panelClassName="w-full"
            tabs={list.tabs.map((t) => ({ label: t.label[lang], panel: <ProjectList lang={lang} projects={t.rows} /> }))}
          />
        )}
      </main>
    </>
  );
}
