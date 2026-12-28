/**
 * Browser side of the staff console. Every call goes to this site's /api/staff proxy, which holds the tokens in
 * httpOnly cookies (lib/staff/session.ts); nothing here ever sees a token. Shapes follow API reference Part 3.
 */

export type StaffRole = "admin" | "editor" | "checker" | "extractor";

/** GET /auth/me and `user` in a sign-in answer (§26). */
export type Me = {
  id: string;
  username: string;
  display_name: string;
  roles: { role: StaffRole; state: string | null; district_id: string | null }[];
  mfa_enrolled: boolean;
  mfa_required: boolean;
  /** Steps still owed, in order: password_change_required, mfa_enrolment_required, mfa_sign_in_required. */
  pending: string[];
};

/** One field of a kind (GET /kinds, §29; Appendix B). */
export type FieldSpec = {
  key: string;
  type: "text" | "plain" | "date" | "whole" | "year" | "paise" | "number" | "bool" | "code" | "ref" | (string & {});
  label: string;
  required: boolean;
  language?: string;
  list?: string | null;
  codes?: string[];
  targets?: string[];
  literals?: string[];
  /** Part of the record's ID: given when adding, never edited. */
  create_only?: boolean;
  /** Required when a record is added, even where `required` is false (a person's Malayalam name, A2). */
  required_on_create?: boolean;
  /** An example for the empty box and a line under it, where the server gives them. */
  placeholder?: string;
  help?: string;
  /** Code fields: each code with its readable label. */
  options?: { code: string; label: string }[];
};

export type KindSpec = {
  kind: string;
  label: string;
  fields: FieldSpec[];
  can_create: boolean;
  needs_source?: boolean;
  columns?: string[];
  /** The kinds whose records hang on this one, and the field (`via`) that links them. */
  sections?: { kind: string; label: string; via: string }[];
};

export type Shown = {
  value: unknown;
  claim_id: string;
  valid_from: string;
  source: string | null;
  source_kind: string | null;
  verified: boolean;
};

export type HistoryEntry = {
  chain_seq: number;
  claim_id: string;
  /** Plain text, or `{en}` for reasons the server writes itself ("A newer source record gives a new value."). */
  reason: string | { en?: string } | null;
  recorded_at: string;
  recorded_by: string | null;
  source: string | null;
  source_kind: string | null;
  valid_from: string | null;
  value: unknown;
};

/** GET /records/{id} (§29). */
export type RecordDetail = {
  id: string;
  kind: string;
  redirected_from: string | null;
  withdrawn: boolean;
  withdrawal_history: HistoryEntry[];
  fields: (FieldSpec & { shown: Shown | null; history: HistoryEntry[] })[];
};

/**
 * A write's `source` (§29 "The write body"): an existing source (with the page it is cited at), a web link, or a value
 * our research team collected without an official document (A34; refused for criminal cases, money and results).
 */
export type SourceInput =
  | { id: string; page?: number }
  | {
      url: string;
      title: string;
      publisher: string;
      title_ml?: string;
      official_reference?: string;
      page_count?: number;
      document_on?: string;
      record_type?: string;
      link_only?: boolean;
      page?: number;
    }
  | { collector: { team: string; collected_on: string; method: string; note?: string } };

/** One role grant of a staff account (GET /users, §26). */
export type StaffGrant = { id: string; role: StaffRole; state: string | null; district_id: string | null; starts_at: string; expires_at: string | null; revoked_at: string | null };

/** A staff account as GET /users answers it (admins only). The email itself is never returned. */
export type StaffUser = {
  id: string;
  username: string;
  display_name: string;
  is_active: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  deactivated_at: string | null;
  email_set: boolean;
  mfa_enrolled: boolean;
  must_change_password: boolean;
  locked: boolean;
  roles: StaffGrant[];
};

/** A refused or failed staff call: the API's error code, message and details (§6, §29 "Edit error codes"). */
export class StaffError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> | null,
  ) {
    super(message);
    this.name = "StaffError";
  }

  /** `details.fields`: each refused field and its problem(s); on a 400, `details.missing` adds each required field left empty. */
  get fieldErrors(): Record<string, string> {
    const raw = this.details?.fields ?? {};
    // A 422 needs_official_document lists the field keys only: each gets the message.
    const fields = (Array.isArray(raw) ? Object.fromEntries(raw.map((k) => [String(k), this.message])) : raw) as Record<string, unknown>;
    // A 409 warnings_not_accepted also has `details.missing`, but of warning codes, not fields.
    const missing = this.status === 400 && Array.isArray(this.details?.missing) ? (this.details.missing as unknown[]) : [];
    return {
      ...Object.fromEntries(missing.filter((k): k is string => typeof k === "string").map((k) => [k, "This field is required."])),
      ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, Array.isArray(v) ? v.join(" ") : String(v)])),
    };
  }
}

/** Fired when a call finds the session over, so the console shows the sign-in screen. */
export const SIGNED_OUT_EVENT = "pap-staff:signed-out";

/**
 * One staff call. `path` is relative to /staff/v1/ (IDs already encoded). `check` adds ?check=1: the server runs the
 * whole write and saves nothing (§9 "Always preview writes"). Resolves with `data`; throws StaffError.
 */
export async function staff<T>(
  path: string,
  { method = "GET", body, check = false }: { method?: string; body?: unknown; check?: boolean } = {},
): Promise<T> {
  const url = `/api/staff/${path}${check ? `${path.includes("?") ? "&" : "?"}check=1` : ""}`;
  let res: Response;
  try {
    // A FormData body (a file upload) goes as multipart, with the boundary the browser sets.
    const form = body instanceof FormData;
    res = await fetch(url, {
      method,
      credentials: "same-origin",
      headers: body === undefined || form ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch {
    throw new StaffError(0, "network", "The console could not reach the server. Check your connection.", null);
  }
  const json = (await res.json().catch(() => null)) as {
    data: T | null;
    error: { code: string; message: string; details: Record<string, unknown> | null } | null;
  } | null;
  if (!res.ok || !json || json.error) {
    const error = new StaffError(
      res.status,
      json?.error?.code ?? "invalid_response",
      json?.error?.message ?? `The server answered ${res.status}.`,
      json?.error?.details ?? null,
    );
    // A session that ended during work. Not for auth/* calls: a 401 from auth/me is simply "signed out", which the
    // shell shows itself (raising the event there made it reset and ask again, forever).
    if (res.status === 401 && !path.startsWith("auth/")) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    throw error;
  }
  return json.data as T;
}

/** A record ID in a path: public IDs hold ":", "/", "#" and "@" (§5 "IDs in URLs"). */
export const recordPath = (id: string, rest = "") => `records/${encodeURIComponent(id)}${rest}`;

// ---- Roles (§27): show only what the person can do; the API still refuses anything else.

const hasRole = (me: Me, ...roles: StaffRole[]) => me.roles.some((r) => r.role === "admin" || roles.includes(r.role));

/** Add, correct, withdraw, restore records; clear a field. */
export const canEdit = (me: Me) => hasRole(me, "editor");
/** Import CSV on a kind's page (§29): editors, and extractors too (backend answer, 23-12-2026). */
export const canImport = (me: Me) => hasRole(me, "editor", "extractor");
/** The Verified action. */
export const canVerify = (me: Me) => hasRole(me, "checker");
/** Staff accounts and roles (GET /users): admins only. */
export const canAdmin = (me: Me) => me.roles.some((r) => r.role === "admin");

/** "editor · kl", "admin · national". */
/** State codes in roles, in words. shortcut: Kerala only, as PAP covers only Kerala today; add a state here when it is covered. */
export const STATE_NAMES: Record<string, string> = { kl: "Keralam" };
const ROLE_WORDS: Record<string, string> = { admin: "Admin", editor: "Editor", checker: "Checker", extractor: "Extractor" };
/** "Admin · all states", "Editor · Keralam". */
export const roleLabels = (me: Me) =>
  me.roles.map((r) => `${ROLE_WORDS[r.role] ?? r.role} · ${r.state ? (STATE_NAMES[r.state] ?? r.state.toUpperCase()) : "all states"}`);

// ---- Values (§29 "Value types"): read what the form holds into what the API takes.

const MALAYALAM = /[ഀ-ൿ]/;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
/** An Indian mobile number, spaces and hyphens ignored. */
const PHONE = /(^|\D)(\+?91)?[6-9]\d{9}(\D|$)/;

/**
 * The form's text for one field → the value to send, or the problem. "" is no value (`value` undefined); whether a
 * value is required is checked by the caller. The API checks again and its answer wins.
 */
/** A date typed as staff write it, day first (31-03-2026, 31/3/2026 or 31.03.2026), as the API's YYYY-MM-DD; anything else as typed. */
export function dmyToIso(text: string): string {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(text.trim());
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : text.trim();
}

/** A stored date (YYYY-MM-DD) as the form shows it: 31-03-2026. */
export const isoToDmy = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("-") : iso);

export function parseValue(field: FieldSpec, raw: string): { value?: unknown; error?: string } {
  const text = raw.trim();
  if (text === "") return {};
  switch (field.type) {
    case "text":
      if (field.language === "ml" && !MALAYALAM.test(text)) return { error: "Write this in Malayalam script." };
      if (EMAIL.test(text)) return { error: "Remove the email address: contact details are never stored." };
      if (PHONE.test(text.replace(/[\s-]/g, ""))) return { error: "Remove the phone number: contact details are never stored." };
      return { value: text };
    case "plain":
      return { value: text };
    case "date": {
      const iso = dmyToIso(text);
      const ok = /^\d{4}-\d{2}-\d{2}$/.test(iso) && new Date(`${iso}T00:00:00Z`).toISOString().startsWith(iso);
      return ok ? { value: iso } : { error: "Use a real date as DD-MM-YYYY, such as 31-03-2026." };
    }
    case "year":
      return /^\d{4}$/.test(text) ? { value: Number(text) } : { error: "Use a four-digit year." };
    case "whole":
      return /^\d+$/.test(text) && Number.isSafeInteger(Number(text)) ? { value: Number(text) } : { error: "Use a whole number of 0 or more." };
    case "paise":
      return /^\d+$/.test(text) && Number.isSafeInteger(Number(text))
        ? { value: Number(text) }
        : { error: "Use whole paise (₹1 = 100 paise): no decimals, commas or minus sign." };
    case "number": {
      const n = Number(text);
      return Number.isFinite(n) && n >= 0 ? { value: n } : { error: "Use a number of 0 or more." };
    }
    case "bool":
      return text === "true" || text === "false" ? { value: text === "true" } : { error: "Choose yes or no." };
    case "code":
      return !field.codes?.length || field.codes.includes(text) ? { value: text } : { error: "Choose one of the listed codes." };
    default: // ref and any type added later: the API checks it
      return { value: text };
  }
}

/**
 * An amount typed in rupees (Indian grouping allowed: 1,20,00,000; up to 2 decimals) → whole paise as text, which
 * parseValue then checks. Words ("35 lakh"), signs and anything else are returned as typed so parseValue refuses them.
 */
export function rupeesToPaise(raw: string): string {
  const text = raw.trim().replace(/^₹\s*/, "");
  const m = /^(\d{1,3}(?:,\d{2,3})*|\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!m) return raw;
  const whole = m[1].replace(/,/g, "");
  // Digits only, so no float rounding: "12.5" → "12" + "50".
  return (whole + (m[2] ?? "").padEnd(2, "0")).replace(/^0+(?=\d)/, "");
}

/** Stored paise → the rupee text the form shows (no grouping, so it round-trips through rupeesToPaise). */
export function paiseToRupees(value: unknown): string {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) return formText(value);
  const rupees = Math.floor(value / 100);
  const rest = value % 100;
  return rest ? `${rupees}.${String(rest).padStart(2, "0")}` : String(rupees);
}

/** A stored value as the form shows it. */
export function formText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

/** One `next` offer of a write's answer (§29 "What to add next", A33): a follow-on record, already filled in. */
export type NextOffer = {
  action: string;
  label: string;
  method: string;
  path: string;
  body?: { values?: Record<string, unknown>; source?: SourceInput };
  missing?: string[];
  note?: string;
};

/**
 * Where an offer is added in the console: the kind, the parent record and the field that links them, with the values
 * already filled in (the parent field left out) and the source ID to cite. `bulk` for an add-many path (contests for every
 * seat, a range of wards). Null for a path the console does not know.
 */
export function offerTarget(
  offer: NextOffer,
): { kind: string; parent: string; field?: string; values: Record<string, unknown>; source?: string; bulk: boolean } | null {
  const m = /\/records\/([^/?]+)\/(?:add\/([^/?]+)|(contests)\/all-seats|wards\/range)(?:\?(.*))?$/.exec(offer.path);
  if (!m) return null;
  const parent = decodeURIComponent(m[1]);
  const values = { ...offer.body?.values };
  // contests/all-seats and wards/range are offered on the "add a contest" and "add a ward" pages.
  const field = m[2] ? (new URLSearchParams(m[4]).get("via") ?? Object.keys(values).find((k) => values[k] === parent)) : m[3] ? "election_id" : "local_body_id";
  if (field) delete values[field];
  const source = offer.body?.source;
  return {
    kind: m[2] ? decodeURIComponent(m[2]) : m[3] ? "contest" : "ward",
    parent,
    field,
    values,
    source: source && "id" in source ? source.id : undefined,
    bulk: !m[2],
  };
}
