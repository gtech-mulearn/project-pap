"use client";

import { usePersonOverview, usePersonSources } from "@/hooks";
import { PersonShell } from "./PersonShell";
import { SourcesSection } from "./SourcesSection";
import type { PersonViewProps } from "./people.types";

/** Desktop and Phone · 13e · MLA · Sources (Figma 595:78356, 595:78761). */
export function PersonSourcesView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  const { data: sources = [] } = usePersonSources(slug, Boolean(person?.sourceCount));
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="sources">
      <SourcesSection lang={lang} person={person} sources={sources} />
    </PersonShell>
  );
}
