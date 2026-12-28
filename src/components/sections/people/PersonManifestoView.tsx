"use client";

import { useState } from "react";
import { usePersonOverview, usePersonPromises } from "@/hooks";
import type { PromiseStatus } from "@/lib/api/types";
import { ManifestoSection } from "./ManifestoSection";
import { PersonShell } from "./PersonShell";
import type { PersonViewProps } from "./people.types";

/** Desktop and Phone · 13b · MLA and 14b · MP · Manifesto and promises (Figma 595:73196, 595:73684; 595:85786, 595:84977). */
export function PersonManifestoView({ lang, slug }: PersonViewProps) {
  const { data: person } = usePersonOverview(slug);
  // The term and status are this tab's own state (not a store or the URL); null year = the newest term.
  const [year, setYear] = useState<number | null>(null);
  const [filter, setFilter] = useState<PromiseStatus | null>(null);
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = usePersonPromises(
    slug,
    Boolean(person?.promisesAdded),
    year,
    filter,
  );
  if (!person) return null;
  const first = data?.pages[0];
  return (
    <PersonShell lang={lang} person={person} active="manifesto">
      <ManifestoSection
        lang={lang}
        person={person}
        promises={first ? { ...first, items: data.pages.flatMap((page) => page.items) } : null}
        filter={filter}
        onYear={(next) => {
          setYear(next);
          setFilter(null);
        }}
        onFilter={setFilter}
        onMore={hasNextPage ? () => void fetchNextPage() : undefined}
        loadingMore={isFetchingNextPage}
      />
    </PersonShell>
  );
}
