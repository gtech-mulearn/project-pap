"use server";

import { loadPersonFunds } from "./funds";
import { loadPersonOverview } from "./person";
import { loadPersonProjects } from "./projects";
import { readPromiseFilters, type PromiseFilters } from "./promise-filters";
import { loadPersonPromisePage, loadPromiseSlice, type PersonPromisePage, type PromiseTermManifesto } from "./promises";
import { loadPersonSources } from "./sources";

/** The API sends no CORS headers, so the browser asks for a person through these Server Functions. */
export async function fetchPersonOverview(slug: string) {
  return loadPersonOverview(slug);
}

/** A term sent back by the browser ("Show more"): a few manifesto IDs, their counts, whose they are (`front`: a short
 * name per language, or none) and the topic and place the counts are for, nothing else. */
function isTerm(term: unknown): term is PromiseTermManifesto[] {
  const count = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0;
  const front = (f: unknown) =>
    f === undefined ||
    f === null ||
    (Object.prototype.toString.call(f) === "[object Object]" &&
      Object.entries(f).every(([lang, name]) => /^[a-z]{2}$/.test(lang) && typeof name === "string" && name.length <= 100));
  const matches = (value: unknown, pattern: RegExp) => value === undefined || (typeof value === "string" && pattern.test(value));
  return (
    Array.isArray(term) &&
    term.length > 0 &&
    term.length <= 10 &&
    term.every(
      (m) =>
        typeof m?.id === "string" &&
        m.id.startsWith("pap-manifesto:") &&
        m.id.length <= 200 &&
        (m.year === null || count(m.year)) &&
        typeof m.counts === "object" &&
        m.counts !== null &&
        Object.values(m.counts).every(count) &&
        front(m.front) &&
        matches(m.topic, /^[a-z0-9_-]{1,60}$/) &&
        matches(m.place, /^ocd-division\/[a-z0-9_:/.~-]{1,150}$/),
    )
  );
}

/** The first page reads the person and their manifestos; "Show more" sends the term back and reads one slice. */
export async function fetchPersonPromisePage(
  slug: string,
  chosen: PromiseFilters,
  offset: number,
  term?: unknown,
): Promise<PersonPromisePage> {
  const filters = readPromiseFilters(chosen);
  if (Number.isInteger(offset) && offset > 0 && isTerm(term)) {
    const slice = await loadPromiseSlice(term, filters.status, offset);
    return { years: [], year: filters.year, topics: [], place: null, counts: {}, term, ...slice };
  }
  return loadPersonPromisePage(slug, filters, offset);
}

export async function fetchPersonProjects(slug: string) {
  return loadPersonProjects(slug);
}

export async function fetchPersonFunds(slug: string) {
  return loadPersonFunds(slug);
}

export async function fetchPersonSources(slug: string) {
  return loadPersonSources(slug);
}
