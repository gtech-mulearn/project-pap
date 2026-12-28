"use client";

import { useState } from "react";
import { Glyph } from "@/components/art";
import { CorporationIcon } from "@/components/icons";
import { OfficeRow } from "@/components/rows";
import { Card, ToggleGroup, ToggleGroupItem } from "@/components/ui";
import { formatPaise, pick } from "@/lib/api/format";
import { formatDate } from "@/lib/dates";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { MP_FUND, fundYearLabel, fundYears, meterShare, mpFundStatements } from "@/lib/person/fund-summary";
import { FundMeter } from "./FundMeter";
import type { FundsSectionProps } from "./people.types";

/**
 * Figma 13d div#tabp: the MLA funds of the seat for one financial year, one meter per fund, the latest year first.
 * Figma 14d: an MP's MPLADS, with the MP heading and note. Its allocation is a running total for the term, so it shows
 * one card, the newest statement ("Allocated so far this term"), with no year chips, and lists earlier statements.
 * Money is what was allocated, sanctioned or released, never "spent". The link row counts the works paid from these
 * funds and opens the Projects tab; it is left out when there are none.
 */
export function FundsSection({ lang, person, funds, projects }: FundsSectionProps) {
  const { current, earlier } = mpFundStatements(funds ?? []);
  const others = (funds ?? []).filter((item) => item.fund.group !== MP_FUND);
  const years = fundYears(others);
  const [picked, setPicked] = useState<number>();
  // Falls back to the latest year, also when the funds arrive after the first render.
  const year = picked !== undefined && years.includes(picked) ? picked : years.at(-1);

  if (!funds || (year === undefined && !current && earlier.length === 0)) {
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

  const shown = others.filter((item) => item.year === year);
  const groups = new Set(funds.map((item) => item.fund.group).filter(Boolean));
  const projectCount = projects.filter((item) => item.fund?.group && groups.has(item.fund.group)).length;
  const firstFilled = shown.find((item) => meterShare(item) !== null);
  const mp = person.level === "mp";

  return (
    <div className="mt-5 flex flex-col">
      {year !== undefined && (
        <>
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
        </>
      )}
      {(current || earlier.length > 0) && (
        <>
          <h2 className={cn("text-section-heading", year !== undefined && "mt-6")}>{t(lang, "person.mp_fund")}</h2>
          {current && (
            <ul className="mt-3 flex flex-col gap-2.5">
              <FundMeter lang={lang} fund={current} glyph={!firstFilled && meterShare(current) !== null} />
            </ul>
          )}
          {earlier.length > 0 && (
            <>
              <h3 className="mt-4 text-row-title">{t(lang, "person.mp_fund_earlier")}</h3>
              <ul className="mt-2 flex flex-col gap-1 text-row-meta text-muted-foreground">
                {earlier.map((item) => (
                  <li key={item.id}>
                    {t(lang, "person.mp_fund_statement", {
                      date: item.asOf ? formatDate(item.asOf, lang) : fundYearLabel(item.year),
                      amount: item.allocatedPaise !== null ? formatPaise(item.allocatedPaise, lang) : "—",
                    })}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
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
