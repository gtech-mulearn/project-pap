"use client";

import { usePersonOverview, usePersonPromises } from "@/hooks";
import { ManifestoSection } from "./ManifestoSection";
import { PersonShell } from "./PersonShell";
import type { PersonViewProps } from "./people.types";

/** Desktop and Phone · 13b · MLA and 14b · MP · Manifesto and promises (Figma 595:73196, 595:73684; 595:85786, 595:84977). */
export function PersonManifestoView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  const { data: promises = [] } = usePersonPromises(slug, Boolean(person?.promisesAdded));
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="manifesto">
      <ManifestoSection lang={lang} person={person} promises={promises} />
    </PersonShell>
  );
}
