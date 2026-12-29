import type { PromiseStatus } from "@/lib/api/types";

/** What the Manifesto tab shows, kept in its address (?year=&topic=&place=&status=); null = not chosen. */
export type PromiseFilters = {
  /** Election year; null = the newest term. */
  year: number | null;
  /** The API's topic code. */
  topic: string | null;
  /** The seat, as seatCode() writes it. */
  place: string | null;
  status: PromiseStatus | null;
};

export const NO_FILTERS: PromiseFilters = { year: null, topic: null, place: null, status: null };

const STATUSES: Record<PromiseStatus, true> = { completed: true, in_progress: true, no_record: true, stalled: true, modified: true, dropped: true };

/** A seat's API ID in an address: ".../delimitation:2008/pc:12" → "pc-12". */
export const seatCode = (placeId: string) => placeId.split("/").pop()!.replace(":", "-");

/** Filters from an address or the browser: anything that is not a valid year, code or status is dropped. */
export function readPromiseFilters(raw: unknown): PromiseFilters {
  const { year, topic, place, status } = Object(raw) as Record<string, unknown>;
  const code = (value: unknown) => (typeof value === "string" && /^[a-z0-9_-]{1,60}$/.test(value) ? value : null);
  return {
    year: /^\d{4}$/.test(String(year)) ? Number(year) : null,
    topic: code(topic),
    place: code(place),
    status: typeof status === "string" && Object.hasOwn(STATUSES, status) ? (status as PromiseStatus) : null,
  };
}
