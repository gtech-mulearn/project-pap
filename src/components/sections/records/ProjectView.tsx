import Link from "next/link";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { Glyph } from "@/components/art/Glyph";
import { PlaceSection } from "@/components/cards/PlaceSection";
import { OpinionBox } from "@/components/reader";
import { liveCopy } from "@/data/live-copy";
import { formatPaise } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { v6Href } from "@/lib/district";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { ChainSteps } from "./ChainSteps";
import { RecordBadge } from "./RecordBadge";
import { RecordShell } from "./RecordShell";
import { SourceCard } from "./SourceCard";
import { StatCards } from "./StatCards";
import type { ProjectViewProps } from "./records.types";

/** The steps that make a work Completed. */
const CERTIFICATES = ["completion_certificate", "utilisation_certificate"];

/**
 * Desktop and Phone · 19 / 19a Project (Figma 595:105553, 595:107893): who pays and who approved, the money and the
 * source. A step the API does not name for a work (who proposed, approved or carries it out) says "Not added yet".
 * The place (crumbs, chain) renders only when the work names a seat or local body with a page.
 * Site checks (v1.2 observations) sit beside the money, labelled as what the team saw, never as official figures.
 * Public opinion (residents' ratings and private comments) comes last, in its own box, apart from the record.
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
      source: project.sanctionedSource
        ? { href: localePath(lang, routes.record(project.sanctionedSource)), label: t(lang, "records.project.sanctionedSource") }
        : undefined,
    },
    project.releasedPaise !== null && {
      id: "released",
      label: t(lang, "records.project.released"),
      value: formatPaise(project.releasedPaise, lang),
      awaitingVerification: project.releasedAwaiting,
      source: project.releasedSource
        ? { href: localePath(lang, routes.record(project.releasedSource)), label: t(lang, "records.project.releasedSource") }
        : undefined,
    },
    project.spentPaise != null && {
      id: "spent",
      label: t(lang, "records.project.spent"),
      value: formatPaise(project.spentPaise, lang),
      awaitingVerification: project.spentAwaiting,
      source: project.spentSource
        ? { href: localePath(lang, routes.record(project.spentSource)), label: t(lang, "records.project.spentSource") }
        : undefined,
    },
  ].filter((c) => !!c);
  const trail = project.trail ?? [];
  // A portal completion report is not a completion certificate: the status stays, the report is named beside it.
  const report = trail.findLast((s) => s.type === "completion_report");
  const reportedOn = report?.on;
  // Says why the status stays (#255). Never beside "Completed", which already means a certificate exists.
  const noCertificate = report && project.status !== "done" && !trail.some((s) => CERTIFICATES.includes(s.type));

  return (
    <RecordShell
      lang={lang}
      recordId={project.id}
      changesId={project.id}
      trail={[
        { label: t(lang, "district.kerala"), href: localePath(lang, "/") },
        ...(place ? [{ label: place.name[lang], href: v6Href(lang, place.href) }] : []),
        // The works of its place, or every work when it names none (#123).
        { label: t(lang, "records.project.list"), href: localePath(lang, place?.worksHref ?? routes.projects()) },
        { label: title },
      ]}
      chain={place?.chain}
      eyebrow={t(lang, "records.project.eyebrow")}
      title={title}
      titleAwaiting={project.titleAwaiting}
      summary={
        <>
          {project.location && (
            <span className="inline-flex items-center gap-1.5">
              {project.location[lang]}
              {project.locationAwaiting && <VerifyMark lang={lang} />}
            </span>
          )}
          {/* Why the page names no place: someone checked the official record (#105). */}
          {project.noPlace && !place && (
            <span>
              {t(lang, "records.project.noPlace")}
              {project.noPlace.awaiting && <> <VerifyMark lang={lang} /></>}
            </span>
          )}
          <RecordBadge status={project.status} label={project.statusLabel[lang]} />
          {/* Figma: the steaming puttu perches on "In progress" only */}
          {project.status === "going" && <Glyph name="puttu-steam" size={58} className="-my-4" />}
          {reportedOn && <span>{t(lang, "records.project.completionReported", { date: formatDate(reportedOn, lang) })}</span>}
          {noCertificate && <span>{t(lang, "records.project.noCertificate")}</span>}
          {/* The title's own document (#63); the Source box below lists every document the page cites. */}
          {project.titleSource && (
            <Link
              href={localePath(lang, routes.record(project.titleSource))}
              aria-label={t(lang, "records.project.titleSource")}
              className="text-row-meta underline underline-offset-4"
            >
              {t(lang, "records.source")}
            </Link>
          )}
        </>
      }
    >
      <div className="mt-8 flex flex-col gap-10 desk:mt-10 desk:flex-row desk:items-start desk:gap-6">
        {/* The sources sit right under who pays and who approved (#63). */}
        <div className="flex flex-1 flex-col gap-10">
          <PlaceSection title={t(lang, "records.project.whoPays")} className="relative">
            <Glyph name="chenda" size={50} className="pointer-events-none absolute top-1 right-1.5 max-desk:hidden" />
            <ChainSteps
              steps={[
                { label: t(lang, "records.project.fund"), value: project.fund?.[lang] ?? notAdded },
                { label: t(lang, "records.project.recommended"), value: steps?.recommended?.[lang] ?? notAdded },
                { label: t(lang, "records.project.approved"), value: steps?.approved?.[lang] ?? notAdded },
                { label: t(lang, "records.project.carried"), value: steps?.carried?.[lang] ?? notAdded },
              ]}
            />
          </PlaceSection>
          {/* Every document the work cites, so each figure on the page links to its source (#63). */}
          {project.sources.length > 0 && (
            <PlaceSection title={t(lang, "records.source")}>
              {project.sources.map((record) => (
                <SourceCard key={record.id} lang={lang} record={record} />
              ))}
            </PlaceSection>
          )}
        </div>
        <aside className="flex shrink-0 flex-col gap-8 desk:w-95">
          <PlaceSection title={t(lang, "records.project.money")}>
            {money.length > 0 ? (
              <StatCards lang={lang} cards={money} />
            ) : (
              <p className="text-note text-muted-foreground">{notAdded}</p>
            )}
          </PlaceSection>
          {trail.length > 0 && (
            <PlaceSection title={t(lang, "records.project.steps")}>
              <ol className="flex flex-col gap-2">
                {trail.map((step, i) => (
                  <li key={i} className="rounded-md border-2 border-border bg-card px-3.5 py-3">
                    <p className="text-row-title">
                      {step.label[lang]}
                      {step.paise !== null && <> · {formatPaise(step.paise, lang)}</>}
                      {step.awaiting && <> <VerifyMark lang={lang} /></>}
                    </p>
                    <p className="text-row-meta text-muted-foreground">
                      {step.on ? formatDate(step.on, lang) : liveCopy.notAddedYet[lang]}
                      {step.source && (
                        <>
                          {" · "}
                          <Link href={localePath(lang, routes.record(step.source))} className="underline underline-offset-4">
                            {t(lang, "records.source")}
                          </Link>
                        </>
                      )}
                    </p>
                  </li>
                ))}
              </ol>
            </PlaceSection>
          )}
          {project.siteChecks && project.siteChecks.length > 0 && (
            <PlaceSection title={t(lang, "records.project.siteChecks")}>
              <p className="text-row-meta text-muted-foreground">{t(lang, "records.project.siteChecksNote")}</p>
              <ul className="flex flex-col gap-2">
                {project.siteChecks.map((c) => (
                  <li key={c.id} className="rounded-md border-2 border-dashed border-border bg-card px-3.5 py-3">
                    <p className="text-row-title">
                      {c.text[lang]}
                      {c.awaiting && <> <VerifyMark lang={lang} /></>}
                    </p>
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
          {project.id && <OpinionBox lang={lang} workId={project.id} initial={project.rating ?? null} />}
        </aside>
      </div>
    </RecordShell>
  );
}
