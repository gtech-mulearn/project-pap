import { Glyph } from "@/components/sections/places/Glyph";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { liveCopy } from "@/data/live-copy";
import { formatPaise } from "@/lib/api/format";
import { v6Href } from "@/lib/district";
import { localePath, t } from "@/lib/i18n";
import { ChainSteps } from "./ChainSteps";
import { RecordBadge } from "./RecordBadge";
import { RecordShell } from "./RecordShell";
import { SourceCard } from "./SourceCard";
import { StatCards } from "./StatCards";
import type { ProjectViewProps } from "./records.types";

/**
 * Desktop and Phone · 19 / 19a Project (Figma 595:105553, 595:107893): who pays and who approved, the money and the
 * source. Values the API does not publish for a work (who recommended, approved and carries it out) say "Not added yet".
 * The place (line, chain, crumbs) and the approvals render only when given: a work carries neither on the API yet.
 * Site checks (v1.2 observations) sit beside the money, labelled as what the team saw, never as official figures.
 */
export function ProjectView({ lang, project }: ProjectViewProps) {
  const notAdded = liveCopy.notAddedYet[lang];
  const title = project.title[lang];
  const { place, steps } = project;
  const money = [
    project.sanctionedPaise !== null && {
      id: "sanctioned",
      label: t(lang, "records.project.sanctioned"),
      value: formatPaise(project.sanctionedPaise, lang),
      awaitingVerification: project.sanctionedAwaiting,
    },
    project.releasedPaise !== null && {
      id: "released",
      label: t(lang, "records.project.released"),
      value: formatPaise(project.releasedPaise, lang),
      awaitingVerification: project.releasedAwaiting,
    },
  ].filter((c) => !!c);

  return (
    <RecordShell
      lang={lang}
      preview={project.preview}
      trail={[
        { label: t(lang, "district.kerala"), href: localePath(lang, "/") },
        ...(place
          ? [
              { label: place.name[lang], href: v6Href(lang, place.href) },
              { label: t(lang, "records.project.list"), href: place.projectsHref },
            ]
          : []),
        { label: title },
      ]}
      chain={place?.chain}
      eyebrow={t(lang, "records.project.eyebrow")}
      title={title}
      summary={
        <>
          {project.location && <span>{project.location[lang]}</span>}
          <RecordBadge status={project.status} label={project.statusLabel[lang]} />
          {/* Figma: the steaming puttu perches on "In progress" only */}
          {project.status === "going" && <Glyph name="puttu-steam" size={58} className="-my-4" />}
        </>
      }
    >
      <div className="mt-8 flex flex-col gap-10 desk:mt-10 desk:flex-row desk:items-start desk:gap-6">
        <PlaceSection title={t(lang, "records.project.whoPays")} className="relative flex-1">
          <Glyph name="chenda" size={50} className="pointer-events-none absolute top-1 right-1.5 max-desk:hidden" />
          <ChainSteps
            steps={[
              { label: t(lang, "records.project.fund"), value: project.fund?.[lang] ?? notAdded },
              { label: t(lang, "records.project.recommended"), value: steps?.recommended[lang] ?? notAdded },
              { label: t(lang, "records.project.approved"), value: steps?.approved[lang] ?? notAdded },
              { label: t(lang, "records.project.carried"), value: steps?.carried[lang] ?? notAdded },
            ]}
          />
        </PlaceSection>
        <aside className="flex shrink-0 flex-col gap-8 desk:w-95">
          <PlaceSection title={t(lang, "records.project.money")}>
            {money.length > 0 ? (
              <StatCards lang={lang} cards={money} />
            ) : (
              <p className="text-note text-muted-foreground">{notAdded}</p>
            )}
          </PlaceSection>
          {project.siteChecks && project.siteChecks.length > 0 && (
            <PlaceSection title={t(lang, "records.project.siteChecks")}>
              <p className="text-row-meta text-muted-foreground">{t(lang, "records.project.siteChecksNote")}</p>
              <ul className="flex flex-col gap-2">
                {project.siteChecks.map((c) => (
                  <li key={c.id} className="rounded-md border-2 border-dashed border-border bg-card px-3.5 py-3">
                    <p className="text-row-title">{c.text[lang]}</p>
                    <p className="text-row-meta text-muted-foreground">
                      {[
                        c.on,
                        c.stage?.[lang],
                        c.donePct !== null ? t(lang, "records.project.donePct", { n: c.donePct }) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </PlaceSection>
          )}
          {project.sources[0] && (
            <PlaceSection title={t(lang, "records.source")}>
              <SourceCard lang={lang} record={project.sources[0]} />
            </PlaceSection>
          )}
        </aside>
      </div>
    </RecordShell>
  );
}
