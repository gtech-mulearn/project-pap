"use server";

import { personName } from "@/lib/api/adapters/person";
import { localizeFact } from "@/lib/api/format";
import { getPerson, getWork } from "@/lib/api/services";
import type { Localized } from "@/lib/i18n";

/** A Worker may make 50 subrequests per request on the free plan; a reader's list rarely names that many records. */
const MAX_IDS = 40;
const NAMED = /^pap-(work|person):/;

/**
 * Names of the records a reader's messages are about (a project's title, a person's name), for "My messages". The
 * API sends no CORS headers, so the browser asks here. Other kinds, unknown IDs and failed reads are left out.
 */
export async function fetchRecordNames(ids: unknown): Promise<Record<string, Localized>> {
  const wanted = [...new Set(Array.isArray(ids) ? ids : [])]
    .filter((id): id is string => typeof id === "string" && NAMED.test(id))
    .slice(0, MAX_IDS);
  const named = await Promise.all(
    wanted.map(async (id): Promise<[string, Localized] | null> => {
      try {
        if (id.startsWith("pap-work:")) {
          const work = await getWork(id);
          return work?.title ? [id, localizeFact(work.title)] : null;
        }
        const person = await getPerson(id);
        return person ? [id, personName(person)] : null;
      } catch {
        return null;
      }
    }),
  );
  return Object.fromEntries(named.filter((n): n is [string, Localized] => !!n && !!(n[1].en || n[1].ml)));
}
