import { formatDate } from "@/lib/dates";
import { t, type Lang } from "@/lib/i18n";
import type { LocalHead, Office, WardOffice } from "@/lib/routes";
import type { CurrentOffice } from "./person.types";

export const LOCAL_HEADS: readonly LocalHead[] = ["mayor", "chairperson", "president"];
export const WARD_OFFICES: readonly WardOffice[] = ["councillor", "member"];

export function isLocalHead(value: string): value is LocalHead {
  return (LOCAL_HEADS as readonly string[]).includes(value);
}

export function isWardOffice(value: string): value is WardOffice {
  return (WARD_OFFICES as readonly string[]).includes(value);
}

/** A local body office (head or ward member): its page is one page, with no tabs (Figma 15 to 15c). */
export function isLocalOffice(value: string): value is LocalHead | WardOffice {
  return isLocalHead(value) || isWardOffice(value);
}

export function isOffice(value: string): value is Office {
  return value === "mla" || value === "mp" || isLocalOffice(value);
}

/**
 * The v6 page office of an office row: mla, mp, a local body head's role, councillor, or member (a panchayat's ward
 * member, role "ward_member"); null for anyone else.
 */
export function officeOf(row: { level: string; role: string }): Office | null {
  if (row.level === "mla" || row.level === "mp") return row.level;
  if (row.level === "local_body_head") return isLocalHead(row.role) ? row.role : null;
  if (row.level === "ward_member") return row.role === "councillor" ? "councillor" : row.role === "ward_member" ? "member" : null;
  return null;
}

/**
 * A local body as its head's rung and a president's eyebrow name it, "GRAMA PANCHAYAT · KUNNUKARA" (Figma 15 to
 * 15c): the kind, then the name without it. A name that does not end in its kind is shown whole.
 */
export function localBodyCaption(lang: Lang, level: LocalHead, body: string) {
  const kind = t(lang, `person.kind_${level}`);
  if (!body.endsWith(` ${kind}`)) return body;
  return t(lang, "person.local_body_rung", { kind, place: body.slice(0, -kind.length - 1) });
}

/** One office's own dates: "Since 18 May 2026", or its term when the day it started is not known. */
export function officeDates(lang: Lang, { start, term }: CurrentOffice): string | null {
  if (start) return t(lang, "person.since", { from: formatDate(start, lang) });
  return term && t(lang, "person.term", term);
}
