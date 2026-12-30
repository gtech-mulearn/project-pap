"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { usePersonOverview, usePersonPromises } from "@/hooks";
import type { PersonOverview } from "@/lib/person";
import { readPromiseFilters } from "@/lib/person/promise-filters";
import { ManifestoSection } from "./ManifestoSection";
import { PersonShell } from "./PersonShell";
import type { ManifestoSectionProps, PersonViewProps } from "./people.types";

function Tab({ lang, person }: Pick<PersonViewProps, "lang"> & { person: PersonOverview }) {
  const path = usePathname();
  const query = useSearchParams().toString();
  const filters = readPromiseFilters(Object.fromEntries(new URLSearchParams(query)));
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isPlaceholderData } = usePersonPromises(
    person.slug,
    person.promisesAdded,
    filters,
  );
  const first = data?.pages[0];
  // Added, but not here yet: "not added yet" would be wrong (#103).
  if (person.promisesAdded && !first) return null;

  // The address alone changes (Next's useSearchParams follows it), so the page is not loaded again.
  const onFilters: ManifestoSectionProps["onFilters"] = (next) => {
    const params = new URLSearchParams(query);
    for (const [name, value] of Object.entries(next)) {
      if (value) params.set(name, String(value));
      else params.delete(name);
    }
    window.history.pushState(null, "", params.size ? `${path}?${params}` : path);
  };

  return (
    <ManifestoSection
      lang={lang}
      person={person}
      promises={first ? { ...first, items: data.pages.flatMap((page) => page.items) } : null}
      filters={filters}
      onFilters={onFilters}
      onMore={hasNextPage ? () => void fetchNextPage() : undefined}
      loading={isPlaceholderData}
      loadingMore={isFetchingNextPage}
    />
  );
}

/**
 * Desktop and Phone · 13b · MLA and 14b · MP · Manifesto and promises (Figma 595:73196, 595:73684; 595:85786, 595:84977).
 * The term, topic, place and status live in the address; the server sends the unfiltered list, and the browser asks for
 * the filtered one. No Suspense around useSearchParams: the page renders per request, and a boundary this big made React
 * send the list twice (its fallback, then itself).
 */
export function PersonManifestoView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  if (!person) return null;
  return (
    <PersonShell lang={lang} person={person} active="manifesto">
      <Tab lang={lang} person={person} />
    </PersonShell>
  );
}
