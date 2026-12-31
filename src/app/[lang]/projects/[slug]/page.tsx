import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { QueryProvider } from "@/components/providers";
import { PlaceError } from "@/components/sections/places";
import { ProjectView } from "@/components/sections/records";
import { loadProject, type LiveProject } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { isLang, localePath } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/projects/[slug]">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const project = await loadProject(decodeURIComponent(slug)).catch(() => null);
  return project
    ? pageMeta({
        lang,
        path: routes.project(decodeURIComponent(slug)),
        title: project.title[lang],
        description: describe(project.title[lang], project.statusLabel[lang], project.fund?.[lang], project.place?.name[lang]),
      })
    : {};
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
    <QueryProvider>
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        <ProjectView lang={lang} project={project} />
        <AsOf lang={lang} date={pageAsOf()} />
      </main>
    </QueryProvider>
  );
}
