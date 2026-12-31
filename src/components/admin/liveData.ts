/** Shapes of the live spreadsheet import (/staff/v1/live-sheets and /live-imports, API reference §38). Admins only. */

export type LiveSheet = { code: string; name: string; url: string };

/** One line of a before-and-after table. `*_label` is the readable form of a link, a code or an amount. */
export type Change = {
  field: string | null;
  label: string;
  before: unknown;
  after: unknown;
  before_label?: string | null;
  after_label?: string | null;
  note?: string | null;
  /** The other record this line is about, when it is not the row's own. */
  record?: Named | null;
};

export type Named = { id: string | null; kind: string | null; kind_label: string | null; label: string | null };

export type RunState = "loading" | "ready" | "refused" | "approved" | "importing" | "imported" | "failed";

export type Progress = { stage: string; label: string; percent: number; done: number | null; total: number | null; tab: string | null };

type Summary = {
  fetched: number;
  valid: number;
  new: number;
  updated: number;
  unchanged: number;
  rejected: number;
  to_import: number;
  duplicates: number;
  missing: number;
  missing_fields: number;
  warnings: number;
  values_added: number;
  values_changed: number;
};

type TabCount = { tab: string; fetched: number; new: number; updated: number; unchanged: number; rejected: number };

export type LiveRun = {
  id: string;
  state: RunState;
  sheet: LiveSheet;
  started_by: { id: string; name: string };
  started_at: string;
  fetched_at: string | null;
  finished_at: string | null;
  progress: Progress | null;
  problem: string | null;
  problem_code: string | null;
  summary: Summary | null;
  report: { tabs: TabCount[]; notices: Notice[]; existing_duplicates: unknown[] } | null;
  digest: string | null;
  approval: { by: { id: string; name: string }; at: string } | null;
  can_approve: boolean;
};

/** A problem of the spreadsheet as a whole, or of one row. */
export type Notice = { severity: string; heading: string; where?: string | null; cell?: string | null; column_label?: string | null; problem: string; fix: string | null };

export type ApprovedRun = LiveRun & {
  confirm_token: string;
  final: { to_insert: number; to_update: number; total_affected: number; left_out: number; tabs: { tab: string; new: number; updated: number; rejected: number }[] };
};

export type LiveRecord = {
  tab: string;
  row: number;
  row_key: string;
  label: string;
  outcome: "new" | "updated" | "unchanged" | "rejected";
  record: Named | null;
  changes: Change[];
  problems: Notice[];
  duplicate: boolean;
  duplicate_of: Named[];
  missing_field: boolean;
};

export type PastImport = {
  id: string;
  at: string;
  by: { id: string; name: string };
  sheet: LiveSheet;
  outcome: "imported" | "failed";
  summary: Summary;
  problem: string | null;
};

export const isWorking = (run: LiveRun | null | undefined) => run?.state === "loading" || run?.state === "importing";

/** Where a run stands in the four steps: load, review, confirm, done. */
export function stepOf(run: LiveRun | null | undefined, confirming: boolean): number {
  switch (run?.state) {
    case "ready":
    case "approved":
      return confirming ? 2 : 1;
    case "importing":
      return 2;
    case "imported":
      return 3;
    default:
      return 0;
  }
}

/** "340 of 800 rows, tab Works" for the status bar, or null while there is nothing to count. */
export function progressCount(p: Progress): string | null {
  const counted = p.done !== null && p.total !== null;
  // A download counts bytes, which says little to a reader.
  if (!counted || p.stage === "fetching") return p.tab ? `Tab ${p.tab}` : null;
  const n = `${p.done!.toLocaleString("en-IN")} of ${p.total!.toLocaleString("en-IN")} rows`;
  return p.tab ? `${n}, tab ${p.tab}` : n;
}
