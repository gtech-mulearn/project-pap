"use client";

import { useState } from "react";
import { Glyph } from "@/components/art";
import { CorporationIcon } from "@/components/icons";
import { OfficeRow } from "@/components/rows";
import { Card, ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { fundYearLabel, fundYears, meterShare } from "@/lib/person/fund-summary";
import { FundMeter } from "./FundMeter";
import type { FundsSectionProps } from "./people.types";

/**
 * Figma 13d div#tabp: the MLA funds of the seat for one financial year, one meter per fund, the latest year first.
 * Figma 14d: the same for an MP's MPLADS, with the MP heading and note.
 * Money is what was allocated, sanctioned or released, never "spent". The link row counts the works paid from these
 * funds and opens the Projects tab; it is left out when there are none.
 */
export function FundsSection({ lang, person, funds, projects }: FundsSectionProps) {
  const years = fundYears(funds ?? []);
  const [picked, setPicked] = useState<number>();
  // Falls back to the latest year, also when the funds arrive after the first render.
  const year = picked !== undefined && years.includes(picked) ? picked : years.at(-1);

  if (!funds || year === undefined) {
    return (
      <Card tone="line" className="relative mt-15 px-4 py-3.5">
        <Glyph name="jackfruit" size={46} className="absolute -top-10 right-4" />
        <p className="text-note text-muted-foreground">
          {t(lang, person.level === "mp" ? "person.mp_funds_not_added" : "person.funds_not_added", {
            seat: pick(person.seat.name, lang) ?? "",
          })}
        </p>
      </Card>
    );
  }

  const shown = funds.filter((item) => item.year === year);
  const groups = new Set(funds.map((item) => item.fund.group).filter(Boolean));
  const projectCount = projects.filter((item) => item.fund?.group && groups.has(item.fund.group)).length;
  const firstFilled = shown.find((item) => meterShare(item) !== null);
  const mp = person.level === "mp";

  return (
    <div className="mt-5 flex flex-col">
      <ToggleGroup
        type="single"
        variant="chip"
        size="chip"
        value={String(year)}
        onValueChange={(value) => value && setPicked(Number(value))}
        aria-label={t(lang, "person.fund_year_label")}
        className="flex-wrap gap-2.5"
      >
        {years.map((item) => (
          <ToggleGroupItem key={item} value={String(item)}>
            {fundYearLabel(item)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <h2 className="mt-6 text-section-heading">
        {t(lang, mp ? "person.mp_fund_heading" : "person.funds_heading", { year: fundYearLabel(year) })}
      </h2>
      <ul className="mt-3 flex flex-col gap-2.5">
        {shown.map((item) => (
          <FundMeter key={item.id} lang={lang} fund={item} glyph={item === firstFilled} />
        ))}
      </ul>
      <p className="mt-4 text-note text-muted-foreground">
        {t(lang, mp ? "person.mplads_is_5_cr_a_year" : "mla.the_asset_development_fund_is_5")}
      </p>
      {projectCount > 0 && (
        <OfficeRow
          media={<CorporationIcon className="size-9.5 rounded-sm bg-secondary" />}
          title={
            projectCount === 1
              ? t(lang, "person.funds_projects_link_one")
              : t(lang, "person.funds_projects_link", { count: projectCount })
          }
          href={localePath(lang, routes.office(person.level, person.slug, "/projects"))}
          className="mt-4"
        />
      )}
    </div>
  );
}
