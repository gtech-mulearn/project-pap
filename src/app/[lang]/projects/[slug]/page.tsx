import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { ProjectView } from "@/components/sections/records";
import { pageAlternates } from "@/lib/alternates";
import { loadProject, type LiveProject } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const project = await loadProject(decodeURIComponent(slug)).catch(() => null);
  return project ? { title: `${project.title[lang]} · ${t(lang, "site.name")}`, alternates: pageAlternates(lang, routes.project(decodeURIComponent(slug))) } : {};
}

/** 19 Project, route /projects/[work ID], from GET /works/{id}. */
export default async function ProjectPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const id = decodeURIComponent(slug);
  if (!isLang(lang)) notFound();

  let project: LiveProject | null;
  try {
    project = await loadProject(id);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.project(id))} />;
  }
  if (!project) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <ProjectView lang={lang} project={project} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
