import type { PromiseStatus } from "@/lib/api/types";
import type { PersonPromise } from "./person.types";

/** Election years with promises, newest first (the term chips). Promises with no year are left out. */
export function promiseYears(promises: PersonPromise[]): number[] {
  const years = new Set(promises.flatMap((item) => (item.year === null ? [] : [item.year])));
  return [...years].sort((a, b) => b - a);
}

/** How many promises are in each status. */
export function countByStatus(promises: PersonPromise[]): Partial<Record<PromiseStatus, number>> {
  const counts: Partial<Record<PromiseStatus, number>> = {};
  for (const item of promises) counts[item.status] = (counts[item.status] ?? 0) + 1;
  return counts;
}
