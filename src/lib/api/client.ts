import type { ZodType } from "zod";
import type { Envelope } from "./types";
import { noteApiFailure } from "@/lib/page-cache";
import { noteAsOf } from "./as-of";

/**
 * Server-side client for the PAP public API v1 (docs: pap-v1.md).
 *
 * Server only: the API's address must not reach the browser. Pages are Server Components and call the API while
 * rendering.
 *
 * Base URL: PAP_API_BASE_URL (runtime env, required; see .env.example).
 */
const TIMEOUT_MS = 10_000;
/** Tries per request when the API cannot be reached or does not answer in time (not on an error answer). */
const ATTEMPTS = 2;
/** Matches the API's own Cache-Control (max-age=60). */
const REVALIDATE_SECONDS = 60;
/** URLs whose last good answer is kept; an answer is ~1–170 kB. */
const LAST_GOOD_MAX = 100;
/** How old a saved answer may be and still be served: in a longer outage the page shows the error, not old data. */
const LAST_GOOD_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * The last good answer per URL, served when the API cannot be reached (#57): the page cache drops entries after 60 s,
 * so without this a slow API after a quiet spell shows "Details: network" though a good copy was a minute old.
 * shortcut: per server instance, so it helps only where the page was served before; use the shared cache if that is not enough.
 */
const lastGood = new Map<string, { body: Envelope<unknown>; at: number }>();

/** The URL's last good answer, if it is younger than LAST_GOOD_MAX_AGE_MS. */
function savedAnswer<T>(url: string) {
  const saved = lastGood.get(url);
  if (!saved || Date.now() - saved.at >= LAST_GOOD_MAX_AGE_MS) return undefined;
  noteAsOf(saved.body.as_of);
  return saved.body as Envelope<T> & { data: T };
}

export function apiBaseUrl(): string {
  const url = process.env.PAP_API_BASE_URL;
  if (!url) {
    const message = "PAP_API_BASE_URL is not set. Copy .env.example to .env and fill it in, or set it on the host.";
    console.error(message); // most callers catch the error, so it would not reach the server log
    throw new Error(message);
  }
  return url.replace(/\/+$/, "");
}

/**
 * A failed API request. `code` is the API's error code (bad_request, not_found, …), or "network" when the server
 * could not be reached, or "invalid_response" when the answer was not the documented JSON envelope.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly path: string,
    /** `error.details` of the answer, e.g. the people behind a 409 shared_slug. */
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isNotFound() {
    return this.status === 404;
  }
}

const isObject = (value: unknown) => typeof value === "object" && value !== null && !Array.isArray(value);

type Query = Record<string, string | number | undefined | null>;

/** `schema` is what `data` should look like; `list`: a paged answer, useless without its list and `meta`. */
type Options = { revalidate?: number; schema?: ZodType; list?: boolean };

const reported = new Set<string>();

/**
 * Logs, once per field, where an answer differs from the documented record. Only logged: the live API sends nulls its
 * docs do not mention, on fields a page may not even show, so an error page here would hide good records.
 */
function reportShape(path: string, data: unknown, schema: ZodType) {
  for (const issue of schema.safeParse(data).error?.issues ?? []) {
    const field = issue.path.map((key) => (typeof key === "number" ? "#" : String(key))).join(".");
    const key = `/${path.split("/")[1]} ${field}: ${issue.message}`;
    if (reported.has(key)) continue;
    reported.add(key);
    console.error(`API answer differs from lib/api/types.ts: ${key} (first seen at ${path})`);
  }
}

/**
 * Builds the request URL. Place IDs contain "/" and ":" and go into the path as they are (docs §4); query values are
 * percent-encoded. `path` starts with "/".
 */
function buildUrl(path: string, query?: Query) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  const s = qs.toString();
  return `${apiBaseUrl()}${path}${s ? `?${s}` : ""}`;
}

/** GET one endpoint and return the whole envelope (data plus meta). Throws ApiError on any failure. */
export async function apiGetEnvelope<T>(path: string, query?: Query, options: Options = {}): Promise<Envelope<T> & { data: T }> {
  try {
    return await request<T>(path, query, options);
  } catch (err) {
    // A 4xx is an answer about the record; anything else means the page lacks data it should have.
    const answered = err instanceof ApiError && err.code !== "invalid_response" && err.status >= 400 && err.status < 500 && err.status !== 429;
    if (!answered) noteApiFailure();
    throw err;
  }
}

async function request<T>(path: string, query: Query | undefined, options: Options): Promise<Envelope<T> & { data: T }> {
  const url = buildUrl(path, query);
  let res: Response | undefined;
  for (let attempt = 1; !res; attempt++) {
    try {
      res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        next: { revalidate: options.revalidate ?? REVALIDATE_SECONDS },
      });
    } catch (err) {
      // With a saved answer, serve it now rather than wait up to 10 s more for a second try.
      const saved = savedAnswer<T>(url);
      if (saved) return saved;
      // The API's first answer after a quiet spell can take ~7 s (one past 10 s broke a person page): try once more.
      if (attempt < ATTEMPTS) continue;
      const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
      throw new ApiError(
        0,
        "network",
        timedOut ? `The data service did not answer within ${TIMEOUT_MS / 1000} seconds.` : "The data service could not be reached.",
        path,
      );
    }
  }

  // 5xx: the API or its gateway is down (a 502/503/504 is an HTML page); 429: the API is rate-limiting us (#96).
  // Neither says anything about the record itself.
  if (res.status >= 500 || res.status === 429) {
    const saved = savedAnswer<T>(url);
    if (saved) return saved;
  }

  let body: Envelope<T>;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    throw new ApiError(res.status, "invalid_response", `The data service answered ${res.status} without JSON.`, path);
  }
  // JSON of another shape is an API fault too: said here, not as a TypeError deep in an adapter.
  if (!isObject(body)) {
    throw new ApiError(res.status, "invalid_response", `The data service answered ${res.status} without the documented envelope.`, path);
  }

  if (!res.ok || body.has_error || body.data === null || body.data === undefined) {
    throw new ApiError(
      body.status ?? res.status,
      body.error?.code ?? "invalid_response",
      body.error?.message ?? `The data service answered ${res.status}.`,
      path,
      body.error?.details,
    );
  }
  // Before the answer is kept as the last good one.
  if (options.list && !(isObject(body.meta) && Array.isArray(body.data))) {
    throw new ApiError(res.status, "invalid_response", "The data service answered without the documented list.", path);
  }
  if (options.schema) reportShape(path, body.data, options.schema);
  lastGood.delete(url); // re-insert at the end: the Map's order is the eviction order
  lastGood.set(url, { body, at: Date.now() });
  if (lastGood.size > LAST_GOOD_MAX) lastGood.delete(lastGood.keys().next().value as string);
  noteAsOf(body.as_of);
  return body as Envelope<T> & { data: T };
}

/** GET one endpoint and return its `data`. */
export async function apiGet<T>(path: string, query?: Query, options?: Options): Promise<T> {
  return (await apiGetEnvelope<T>(path, query, options)).data;
}

/** Like apiGet, but a 404 is `null` (the record does not exist) instead of an error. */
export async function apiGetOrNull<T>(path: string, query?: Query, options?: Options): Promise<T | null> {
  try {
    return await apiGet<T>(path, query, options);
  } catch (err) {
    if (err instanceof ApiError && err.isNotFound) return null;
    throw err;
  }
}

/**
 * Every row of a paged list (limit 100 per page, the API maximum): the first page gives `meta.total`, then the other
 * pages are read six at a time (one after another, the 800 ward members took eight round trips). Six, because a Worker
 * queues the requests above that, and TIMEOUT_MS runs in the queue too: with 24 pages at once, the last can time out before they are sent (#231).
 */
export async function apiGetAll<T>(path: string, query?: Query, schema?: ZodType): Promise<T[]> {
  const limit = 100;
  const page = (offset: number) => apiGetEnvelope<T[]>(path, { ...query, limit, offset }, { schema, list: true });
  const first = await page(0);
  const total = first.meta.total ?? first.data.length;
  if (first.data.length === 0 || first.data.length >= total) return first.data;
  const offsets = Array.from({ length: Math.ceil(total / limit) - 1 }, (_, i) => (i + 1) * limit);
  const rest: Awaited<ReturnType<typeof page>>[] = [];
  while (offsets.length > 0) rest.push(...(await Promise.all(offsets.splice(0, 6).map(page))));
  return [first, ...rest].flatMap(({ data }) => data);
}
