import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceError } from "@/components/sections/places";
import { ProjectView } from "@/components/sections/records";
import { previewProject } from "@/data/records-preview";
import { loadProject, type LiveProject } from "@/lib/api";
import { isLang, localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const project = previewProject(slug) ?? (await loadProject(decodeURIComponent(slug)).catch(() => null));
  return project ? { title: `${project.title[lang]} · ${t(lang, "site.name")}` } : {};
}

/**
 * 19 Project, route /projects/[work ID], from GET /works/{id}. The Figma sample projects stay on their v5 page, except
 * in `npm run dev`, where two of them preview this page with Figma sample data (data/records-preview.ts).
 */
export default async function ProjectPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const id = decodeURIComponent(slug);
  if (!isLang(lang)) notFound();
  const sample = previewProject(id);
  if (sample) {
    return (
      <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
        <ProjectView lang={lang} project={sample} />
      </main>
    );
  }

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
    </main>
  );
}
