"use client";

import { usePersonOverview } from "@/hooks";
import { NiyamasabhaSection } from "./NiyamasabhaSection";
import { PersonShell } from "./PersonShell";
import type { PersonViewProps } from "./people.types";

/** Desktop and Phone · 13f · MLA · Niyamasabha (Figma 595:79970, 595:80460). */
export function PersonNiyamasabhaView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="questions">
      <NiyamasabhaSection lang={lang} />
    </PersonShell>
  );
}
