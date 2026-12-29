"use client";

import Link from "next/link";
import { useState } from "react";
import { Glyph } from "@/components/art";
import { RecordStatusBadge } from "@/components/badges";
import { CorporationIcon } from "@/components/icons";
import { OfficeRow } from "@/components/rows";
import { Card, ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { formatPaise, pick } from "@/lib/api/format";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { PersonProject } from "@/lib/person";
import { fundGroups } from "@/lib/person/project-summary";
import { routes } from "@/lib/routes";
import type { ProjectsSectionProps } from "./people.types";

const ALL = "all";

/**
 * Figma 13c div#tabp: the MLA's own works, by fund (the seat's other works are on its page, #47). A chip shows one
 * fund's works; "All" shows every work.
 * Figma 14c (an MP): only the MP fund (MPLADS) works, under one heading, with no chips.
 * Money is what was sanctioned (never "spent"). A row opens the project page (17), which lists the work's sources:
 * the title's own source may be link-only, and its source page is then a 404.
 */
export function ProjectsSection({ lang, person, projects }: ProjectsSectionProps) {
  const [group, setGroup] = useState(ALL);

  // An MP's tab lists only the MP fund's works, so a seat with none of them is "not added yet" too.
  const shown = person.level === "mp" ? projects.filter(isMpFund) : projects;
  if (shown.length === 0) {
    return (
      <Card tone="line" className="relative mt-15 px-4 py-3.5">
        <Glyph name="chenda" size={44} className="absolute -top-10 right-4" />
        <p className="text-note text-muted-foreground">
          {t(lang, person.level === "mp" ? "person.projects_not_added" : "person.projects_not_added_mla", { seat: pick(person.seat.name, lang) ?? "" })}
          {person.level === "mla" && person.seat.slug && (
            <>
              {" "}
              <Link href={localePath(lang, routes.place(person.seat.slug))} className="underline underline-offset-4">
                {t(lang, "person.projects_on_seat_page")}
              </Link>
            </>
          )}
        </p>
      </Card>
    );
  }

  if (person.level === "mp") return <MpProjects lang={lang} projects={shown} />;

  const groups = fundGroups(projects);
  const listed = group === ALL ? projects : projects.filter((item) => item.fund?.group === group);

  return (
    <div className="mt-5 flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <Glyph name="chenda" size={44} className="-mt-2.5 shrink-0" />
        <ToggleGroup
          type="single"
          variant="chip"
          size="chip"
          value={group}
          onValueChange={(value) => value && setGroup(value)}
          aria-label={t(lang, "person.project_fund_label")}
          className="min-w-0 flex-wrap gap-2.5"
        >
          <ToggleGroupItem value={ALL}>{t(lang, "person.projects_all", { count: projects.length })}</ToggleGroupItem>
          {/* A long fund name wraps inside its chip instead of widening the page (#110). */}
          {groups.map((item) => (
            <ToggleGroupItem key={item.group} value={item.group} className="h-auto min-h-9.5 py-1.5 text-left whitespace-normal">
              {t(lang, "person.fund_chip", { fund: fundLabel(item, lang) ?? "", count: item.count })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <ProjectRows lang={lang} projects={listed} fundName={(item) => fundLabel(item.fund, lang)} />
    </div>
  );
}

/** The API's fund group of the MP Local Area Development Scheme. */
const MP_FUND = "mp_fund";

function isMpFund(project: PersonProject) {
  return project.fund?.group === MP_FUND;
}

/** The fund's name; the API has MPLADS only in English, so a Malayalam page uses the Funds tab's name until it has one (#71). */
function fundLabel(fund: PersonProject["fund"], lang: Lang) {
  if (fund?.group === MP_FUND && !fund.name[lang]) return t(lang, "person.mplads");
  return pick(fund?.name, lang);
}

/** Figma 14c div#tabp: "MP fund works · N", the chenda perched on the list (perch-tr: top -38, right 6), the rows. */
function MpProjects({ lang, projects }: { lang: Lang; projects: PersonProject[] }) {
  return (
    <div className="mt-5 flex flex-col gap-4">
      <h2 className="text-section-heading">{t(lang, "person.mp_fund_works", { count: projects.length })}</h2>
      <div className="relative mt-4.5">
        <Glyph name="chenda" size={48} className="absolute -top-9.5 right-1.5" />
        <ProjectRows lang={lang} projects={projects} fundName={() => t(lang, "person.mp_fund")} />
      </div>
    </div>
  );
}

function ProjectRows({
  lang,
  projects,
  fundName,
}: {
  lang: Lang;
  projects: PersonProject[];
  fundName: (project: PersonProject) => string | null | undefined;
}) {
  return (
    <ul className="flex flex-col gap-2.5">
      {projects.map((item) => (
        <li key={item.id}>
          <OfficeRow
            media={<CorporationIcon className="size-9.5 rounded-sm bg-secondary" />}
            title={pick(item.title, lang) ?? t(lang, "person.project_untitled")}
            titleMark={item.titleAwaiting ? <VerifyMark lang={lang} /> : undefined}
            meta={[
              fundName(item),
              item.sanctionedPaise !== null &&
                t(lang, "person.amount_sanctioned", { amount: formatPaise(item.sanctionedPaise, lang) }),
            ]
              .filter(Boolean)
              .join(" · ")}
            end={<RecordStatusBadge lang={lang} status={item.status} />}
            href={localePath(lang, routes.project(item.id))}
            className="flex-wrap"
          />
        </li>
      ))}
    </ul>
  );
}
