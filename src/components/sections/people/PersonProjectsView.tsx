"use client";

import { usePersonOverview, usePersonProjects } from "@/hooks";
import { PersonShell } from "./PersonShell";
import { ProjectsSection } from "./ProjectsSection";
import type { PersonViewProps } from "./people.types";

/** Desktop and Phone · 13c · MLA and 14c · MP · Projects (Figma 595:75156, 595:75527; 595:87508, 595:87827). */
export function PersonProjectsView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  // projectCount is null while the API says works are "not_added_yet".
  const { data: projects = [] } = usePersonProjects(slug, person?.projectCount != null);
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="projects">
      <ProjectsSection lang={lang} person={person} projects={projects} />
    </PersonShell>
  );
}
