import type { IncrementalCache } from "@opennextjs/aws/types/overrides.js";
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";

/**
 * Pages (`revalidate = 60`, the prerendered ones) and API data (`fetch` with `next.revalidate`) were cached nowhere:
 * the default "dummy" cache made every request render the page and fetch its data again, which took the Worker past
 * its CPU limit (Error 1102). Entries live in the isolate's memory and, for 60 seconds, in the data centre's Cache API
 * (shared by all its isolates). An entry older than REVALIDATE_MS is a miss, so it is rendered again on the next
 * request: no revalidation queue, KV namespace or R2 bucket is needed.
 * shortcut: each data centre warms its own cache; move to the KV or R2 cache if hit rates stay low.
 */
const REVALIDATE_MS = 60_000; // = `revalidate = 60` on the pages and REVALIDATE_SECONDS in src/lib/api/client.ts
const MAX_ENTRIES = 100; // a page or an API list is ~10–170 kB; an isolate has 128 MB in all

const entries = new Map<string, { value: unknown; lastModified: number }>();

const memoryCache: IncrementalCache = {
  name: "pap-memory-incremental-cache",
  get: (async (key: string, cacheType?: string) => {
    const k = `${cacheType ?? "cache"}:${key}`;
    const entry = entries.get(k);
    if (!entry) return null;
    if (Date.now() - entry.lastModified > REVALIDATE_MS) {
      entries.delete(k);
      return null;
    }
    return entry;
  }) as IncrementalCache["get"],
  async set(key, value, cacheType) {
    const k = `${cacheType ?? "cache"}:${key}`;
    entries.delete(k); // re-insert at the end: the Map's order is the eviction order
    entries.set(k, { value, lastModified: Date.now() });
    if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value as string);
  },
  async delete(key) {
    for (const type of ["cache", "fetch", "composable"]) entries.delete(`${type}:${key}`);
  },
};

export default defineCloudflareConfig({ incrementalCache: () => withRegionalCache(memoryCache, { mode: "short-lived" }) });
