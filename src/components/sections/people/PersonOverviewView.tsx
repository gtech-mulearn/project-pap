"use client";

import { usePersonOverview } from "@/hooks";
import { PersonShell } from "./PersonShell";
import { ProfileSection } from "./ProfileSection";
import type { PersonProfileViewProps } from "./people.types";

/**
 * Desktop and Phone · 13 · MLA · Overview, its tab named "Profile" (Figma 595:69565, 595:70142).
 * "Explore the record" is left out while the API has no manifesto, works or funds for anyone.
 */
export function PersonOverviewView({ lang, slug, declaration }: PersonProfileViewProps) {
  const { data: person } = usePersonOverview(slug);
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="overview">
      <ProfileSection lang={lang} person={person} declaration={declaration} />
    </PersonShell>
  );
}
