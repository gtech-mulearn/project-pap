"use client";

import { useState } from "react";
import { Glyph } from "@/components/art";
import { RecordStatusBadge } from "@/components/badges";
import { CorporationIcon } from "@/components/icons";
import { OfficeRow } from "@/components/rows";
import { Card, ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { formatPaise, pick } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import { fundGroups } from "@/lib/person/project-summary";
import { routes } from "@/lib/routes";
import type { ProjectsSectionProps } from "./people.types";

const ALL = "all";

/**
 * Figma 13c div#tabp: the works in the seat, by fund. A chip shows one fund's works; "All" shows every work.
 * Money is what was sanctioned (never "spent"). A row opens the work's official order (the v5 source page),
 * because the project page is not built yet.
 */
export function ProjectsSection({ lang, person, projects }: ProjectsSectionProps) {
  const [group, setGroup] = useState(ALL);

  if (person.projectCount === null || projects.length === 0) {
    return (
      <Card tone="line" className="relative mt-15 px-4 py-3.5">
        <Glyph name="chenda" size={44} className="absolute -top-10 right-4" />
        <p className="text-note text-muted-foreground">
          {t(lang, "person.projects_not_added", { seat: pick(person.seat.name, lang) ?? "" })}
        </p>
      </Card>
    );
  }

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
          className="flex-wrap gap-2.5"
        >
          <ToggleGroupItem value={ALL}>{t(lang, "person.projects_all", { count: projects.length })}</ToggleGroupItem>
          {groups.map((item) => (
            <ToggleGroupItem key={item.group} value={item.group}>
              {t(lang, "person.fund_chip", { fund: pick(item.name, lang) ?? "", count: item.count })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <ul className="flex flex-col gap-2.5">
        {listed.map((item) => (
          <li key={item.id}>
            <OfficeRow
              media={<CorporationIcon className="size-9.5 rounded-sm bg-secondary" />}
              title={pick(item.title, lang) ?? t(lang, "person.project_untitled")}
              meta={[
                pick(item.fund?.name, lang),
                item.sanctionedPaise !== null &&
                  t(lang, "person.amount_sanctioned", { amount: formatPaise(item.sanctionedPaise, lang) }),
              ]
                .filter(Boolean)
                .join(" · ")}
              end={<RecordStatusBadge lang={lang} status={item.status} />}
              href={item.sourceId ? routes.record(item.sourceId) : undefined}
              className="flex-wrap"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
