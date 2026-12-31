"use client";

import { usePersonOverview } from "@/hooks";
import { PersonShell } from "./PersonShell";
import { PositionSection } from "./PositionSection";
import type { PersonElectionsViewProps } from "./people.types";

/** Desktop and Phone · 13a · MLA and 14a · MP · Political position (Figma 595:71881, 595:72207; 595:85437, 595:84262). */
export function PersonPositionView({ lang, slug, elections }: PersonElectionsViewProps) {
  const { data: person } = usePersonOverview(slug);
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="position">
      <PositionSection lang={lang} person={person} elections={elections} />
    </PersonShell>
  );
}
