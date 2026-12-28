"use server";

import { loadPersonFunds } from "./funds";
import { loadPersonOverview } from "./person";
import { loadPersonProjects } from "./projects";
import type { PromiseStatus } from "@/lib/api/types";
import { loadPersonPromisePage, loadPromiseSlice, type PersonPromisePage, type PromiseTermManifesto } from "./promises";
import { loadPersonSources } from "./sources";

/** The API sends no CORS headers, so the browser asks for a person through these Server Functions. */
export async function fetchPersonOverview(slug: string) {
  return loadPersonOverview(slug);
}

/** A term sent back by the browser ("Show more"): a few manifesto IDs, their counts and whose they are (`front`: a short
 * name per language, or none), nothing else. */
function isTerm(term: unknown): term is PromiseTermManifesto[] {
  const count = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0;
  const front = (f: unknown) =>
    f === undefined ||
    f === null ||
    (Object.prototype.toString.call(f) === "[object Object]" &&
      Object.entries(f).every(([lang, name]) => /^[a-z]{2}$/.test(lang) && typeof name === "string" && name.length <= 100));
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
        front(m.front),
    )
  );
}

/** The first page reads the person and their manifestos; "Show more" sends the term back and reads one slice. */
export async function fetchPersonPromisePage(
  slug: string,
  year: number | null,
  status: PromiseStatus | null,
  offset: number,
  term?: unknown,
): Promise<PersonPromisePage> {
  if (Number.isInteger(offset) && offset > 0 && isTerm(term)) {
    return { years: [], year, counts: {}, term, ...(await loadPromiseSlice(term, status, offset)) };
  }
  return loadPersonPromisePage(slug, year, status, offset);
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
