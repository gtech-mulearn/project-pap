/**
 * Browser side of readers' ratings and messages (API reference §25). Every call goes to this site's /api/reader proxy,
 * which holds the session in an httpOnly cookie; nothing here sees it. Error messages are the API's own (English).
 */

export type ReaderChannel = "email" | "phone";

export type ReaderSettings = {
  channels: ReaderChannel[];
  consent_version: string;
  features: {
    comments: boolean;
    error_reports: boolean;
    ratings: boolean;
    right_of_reply: boolean;
  };
  open: boolean;
};

export type ReaderMe = {
  signed_in: boolean;
  blocked?: boolean;
  email?: string | null;
  missing?: ReaderChannel[];
};

export type Challenge = {
  challenge_id: string;
  channel: ReaderChannel;
  expires_in_seconds: number;
  resend_after_seconds: number;
};

/** GET /works/{id}/rating (public) and, with `mine`, the reader's own GET/PUT/DELETE answer. */
export type WorkRating = {
  average: number | null;
  count: number | null;
  out_of: number;
  shown?: boolean;
  mine?: number | null;
};

export type MessageType = "comment" | "error" | "right_of_reply";

export type ReaderMessage = {
  reference: string;
  type: MessageType;
  issue_kind: string | null;
  text: string;
  page_path: string | null;
  document_url: string | null;
  record_id: string | null;
  state: "received" | "checked" | "closed";
  sent_at: string;
  replies: { text: string; sent_at: string }[];
};

export const ISSUE_KINDS = [
  "number_wrong",
  "wrong_person_or_party",
  "out_of_date",
  "record_missing",
  "translation",
  "other",
] as const;
export const SENDER_ROLES = ["representative", "authorised_person", "party_office"] as const;
export const MAX_TEXT = 2000;

export class ReaderError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> | null,
  ) {
    super(message);
    this.name = "ReaderError";
  }

  /** The reader must (again) prove an email or phone before this can be sent: open the verify step. */
  get needsVerify() {
    return this.code === "sign_in_needed" || this.code === "verification_needed";
  }

  /** The one field a 400 is about (`details.field`, the request's own name), so the form shows it there. */
  get field(): string | undefined {
    return typeof this.details?.field === "string" ? this.details.field : undefined;
  }
}

type Envelope<T> = {
  data: T | null;
  meta?: { total?: number };
  error: { code: string; message: string; details: Record<string, unknown> | null } | null;
};

async function call<T>(path: string, { method = "GET", body }: { method?: string; body?: unknown }) {
  let res: Response;
  try {
    res = await fetch(`/api/reader/${path}`, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ReaderError(0, "network", "Could not reach the server. Check your connection and try again.", null);
  }
  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !json || json.error) {
    throw new ReaderError(
      res.status,
      json?.error?.code ?? "invalid_response",
      json?.error?.message ?? "Something went wrong. Please try again.",
      json?.error?.details ?? null,
    );
  }
  return json;
}

export async function reader<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  return (await call<T>(path, options)).data as T;
}

/** One page of a paged GET (`messages?limit=&offset=`) and `meta.total`, the count of all rows. */
export async function readerPage<T>(path: string): Promise<{ data: T[]; total: number }> {
  const json = await call<T[]>(path, {});
  return { data: json.data ?? [], total: json.meta?.total ?? 0 };
}

/** A work's ID keeps its "/" in the path (the API reads it whole); each part is encoded. */
export const ratingPath = (workId: string) => `works/${workId.split("/").map(encodeURIComponent).join("/")}/rating`;

/** The message for any thrown value; a 429 says how long to wait when the API knows. */
export function errorText(error: unknown): string {
  if (!(error instanceof ReaderError)) return "Something went wrong. Please try again.";
  const wait = Number(error.details?.retry_after_seconds);
  return error.code === "too_many_requests" && wait > 0
    ? `${error.message} Try again in ${Math.ceil(wait / 60)} min.`
    : error.message;
}
