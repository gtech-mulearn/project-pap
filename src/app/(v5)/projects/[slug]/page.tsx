import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { placeCopy } from "@/data/places";
import { manifestoCopy } from "@/data/manifestos";
import { getProject, projectChain, projectCopy, projectParents } from "@/data/projects";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { Fact } from "@/components/ui/Fact";
import { MoneyRow } from "@/components/ui/MoneyRow";
import { RecordCard } from "@/components/ui/RecordCard";
import { StatusBadge } from "@/components/ui/StatusBadge";

type ProjectPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const project = getProject(slug);
  return project ? { title: `${project.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * E – Projects → 17 Project, route /projects/[slug] (go:17; only "drinking-water-pipeline-phase-1" has data).
 * Desktop (≥1024): Figma 194:12605 (EN) / 194:12818 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:12721 (EN) / 194:12934 (ML) — Main px 16, pt 16, pb 32, gap 20.
 */
export default async function ProjectPage({ params }: ProjectPageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={projectCopy.phoneTitle.project[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={projectChain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
      />
      {/* Figma: … › Kalamassery (go:04) › Projects (go:16) › current */}
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[
          { label: placeCopy.crumbs.kerala, href: routes.browse() },
          { label: placeCopy.crumbs.district, href: routes.browse() },
          ...projectParents.map((p) => ({ label: p.name, href: p.href })),
          { label: projectCopy.crumb, href: routes.projectsIn(project.place) },
          { label: project.crumb },
        ]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{project.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{project.title[lang]}</h1>
          <p className="t-body w-full text-body">{project.location[lang]}</p>
          <StatusBadge status={project.status} label={projectCopy.statusLabels[project.status][lang]} />
        </div>

        {/* Facts wrap: desktop gap 12 / 24, phone 12 / 16 */}
        <Block title={project.factsTitle[lang]}>
          <div className="flex w-full flex-wrap content-start items-start gap-x-4 gap-y-3 desktop:gap-x-6">
            {project.facts.map((f) => (
              <Fact key={f.label.en} label={f.label[lang]} value={f.value[lang]} />
            ))}
          </div>
        </Block>

        <Block title={project.moneyTitle[lang]}>
          {project.money.map((m) => (
            <MoneyRow key={m.label.en} label={m.label[lang]} value={m.value[lang]} />
          ))}
        </Block>

        <Block title={project.sourceTitle[lang]}>
          <RecordCard
            href={routes.record(project.record.id)}
            kind={project.record.kind[lang]}
            title={project.record.title[lang]}
            issuer={project.record.issuer[lang]}
            recordId={project.record.recordId}
            viewLabel={manifestoCopy.viewRecord[lang]}
          />
        </Block>
      </main>
    </>
  );
}
