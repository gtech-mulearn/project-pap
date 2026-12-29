"use client";

import { usePersonFunds, usePersonOverview, usePersonProjects } from "@/hooks";
import { FundsSection } from "./FundsSection";
import { PersonShell } from "./PersonShell";
import type { PersonViewProps } from "./people.types";

/** Desktop and Phone · 13d · MLA and 14d · MP · Funds (Figma 595:76653, 595:77079; 595:88797, 595:89231). */
export function PersonFundsView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  const { data: funds = null } = usePersonFunds(slug);
  // The works list only feeds the "See the N projects" row; asked for once works are added. A failed load leaves it
  // empty, so the row is hidden (it shows only for 1 or more), never "0 projects"; the funds still show.
  const { data: projects = [] } = usePersonProjects(slug, person?.projectCount != null, { throwOnError: false });
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="funds">
      <FundsSection lang={lang} person={person} funds={funds} projects={projects} />
    </PersonShell>
  );
}
