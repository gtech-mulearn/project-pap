"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2Icon, XIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { cloneElement, isValidElement, useId, useState, type ReactElement, type ReactNode } from "react";
import { consoleRoutes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { StaffError, recordPath, staff, type KindSpec, type RecordDetail } from "@/lib/staff/client";
import { Button } from "./Button";
import { categoryOf, kindHref, kindLabel, splitLabel } from "./catalogue";
import { Picker } from "./Picker";
import { lastList } from "./remember";
import type { Option } from "./SearchSelect";

/** Small building blocks of the staff console. */

export const inputClass =
  "h-control w-full rounded-sm border border-input bg-card px-3 text-body transition-colors placeholder:text-muted-foreground hover:border-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:bg-secondary aria-invalid:border-destructive";

/** The buttons at the end of a long form, kept in sight at the very bottom of the page or pop-up while it scrolls. */
export const actionBarClass = "sticky -bottom-5 z-10 flex flex-wrap items-center gap-2 border-t border-border bg-card py-3";

/** A file box: the browser's own control with the console's button. */
export const fileClass =
  "w-full cursor-pointer rounded-sm border border-dashed border-input bg-card p-1.5 text-note file:mr-3 file:h-control-sm file:cursor-pointer file:rounded-sm file:border file:border-solid file:border-input file:bg-card file:px-3 file:font-bold hover:file:bg-accent";

/** One card of a choice shown in full (a role, a state, a source), with its radio button inside. */
export const choiceClass = (chosen: boolean) =>
  cn(
    "flex cursor-pointer items-start gap-2.5 rounded-sm border p-3 text-note transition-colors focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring",
    chosen ? "border-foreground bg-secondary" : "border-border hover:border-input hover:bg-accent",
  );

/** GET /kinds once per tab: the console's form schema. */
export function useKinds() {
  return useQuery({
    queryKey: ["staff", "kinds"],
    queryFn: async () => (await staff<{ kinds: KindSpec[] }>("kinds")).kinds,
    staleTime: Infinity,
  });
}

/** The words a record is known by: its name or title, else the first text value shown, else its ID. */
export function recordTitle(r: RecordDetail): string {
  const shown = (key: string) => r.fields.find((f) => f.key === key)?.shown?.value;
  for (const key of ["name.en", "short_name.en", "title.en", "qualification.en", "role.en", "url", "pin_code", "case_number"]) {
    const v = shown(key);
    if (typeof v === "string" && v) return v;
  }
  const text = r.fields.find((f) => (f.type === "text" || f.type === "plain") && typeof f.shown?.value === "string" && f.shown.value);
  return (text?.shown?.value as string | undefined) ?? r.id;
}

/** A record's readable title, read once (GET /records/{id}); undefined while loading or when it cannot be read. */
export function useRecordTitle(id: string | undefined) {
  const found = useQuery({
    queryKey: ["staff", "record", id],
    enabled: !!id,
    staleTime: 60_000,
    retry: false,
    queryFn: () => staff<RecordDetail>(recordPath(id!)),
  });
  return id && found.error ? "A record that could not be read" : found.data && recordTitle(found.data);
}

/**
 * Drop-down choices from the target kinds (GET /options/{kind}, admin notes A10): live records only, current ones first,
 * ≤ 50 each. An empty `q` lists the first choices, so they show before typing. `filter` narrows them (hints.ts narrowFor).
 */
export async function searchRecords(targets: string[], q: string, kindName: (code: string) => string, filter: Record<string, string> = {}): Promise<Option[]> {
  const query = new URLSearchParams({ ...filter, ...(q && { q }) }).toString();
  const lists = await Promise.all(
    targets.map((t) =>
      staff<{ options: { id: string; label: string | null; detail: string | null }[] }>(`options/${encodeURIComponent(t)}${query ? `?${query}` : ""}`)
        .then((r) =>
          r.options.map((o) => ({
            value: o.id,
            label: o.label ?? o.id,
            // A link-only source's detail repeats its label (the URL): show it once.
            hint: [targets.length > 1 ? kindName(t) : null, o.detail !== o.label ? o.detail : null].filter(Boolean).join(" · ") || undefined,
          })),
        )
        .catch(() => [] as Option[]),
    ),
  );
  return lists.flat();
}

/**
 * An API refusal or failure, with every field problem (named by `labels`, key → label) and any detail the API sent.
 * `onRetry` adds "Try again" (D35), for something that could not be read.
 */
export function ErrorNote({ error, className, labels, onRetry }: { error: unknown; className?: string; labels?: Record<string, string>; onRetry?: () => unknown }) {
  if (!error) return null;
  const e = error instanceof StaffError ? error : null;
  const fields = e ? Object.entries(e.fieldErrors) : [];
  // New warnings came up between the preview and the save (someone changed the data meanwhile).
  const unaccepted = e?.code === "warnings_not_accepted" ? ((e.details?.warnings ?? []) as SaveWarning[]) : null;
  // A 409 changed_meanwhile names the current values by claim ID only: nothing an editor can read (#232).
  const other = e?.details && !unaccepted && e.code !== "changed_meanwhile" ? Object.entries(e.details).filter(([k]) => k !== "fields") : [];
  return (
    <div role="alert" className={cn("rounded-sm border border-l-4 border-destructive bg-card p-3 text-note", className)}>
      <p className="font-bold">{unaccepted ? "Nothing was saved: there are warnings to read. Preview again, then accept them." : e ? e.message : "Something went wrong."}</p>
      {unaccepted && <WarningList warnings={unaccepted} className="mt-2" />}
      {e && <p className="text-row-meta text-muted-foreground">Code: {e.code}{e.status ? ` · HTTP ${e.status}` : ""}</p>}
      {fields.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {fields.map(([k, v]) => (
            <li key={k}>
              <strong>{labels?.[k] ?? k}</strong>: {v}
            </li>
          ))}
        </ul>
      )}
      {other.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {other.map(([k, v]) => (
            <li key={k}>
              <strong>{k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, " ")}</strong>: <DetailValue value={v} />
            </li>
          ))}
        </ul>
      )}
      {onRetry && (
        <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void onRetry()}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** One `details` value in words: records as links, long lists cut short, anything else as compact JSON. */
function DetailValue({ value }: { value: unknown }) {
  const SHOWN = 5;
  if (!Array.isArray(value)) return <>{typeof value === "object" && value !== null ? JSON.stringify(value) : String(value)}</>;
  const more = value.length > SHOWN ? ` and ${value.length - SHOWN} more` : "";
  return (
    <>
      {value.slice(0, SHOWN).map((item, i) => {
        const rec = typeof item === "object" && item !== null && "id" in item ? (item as { id: string; label?: string; name?: string }) : null;
        return (
          <span key={i}>
            {i > 0 && ", "}
            {rec ? (
              <Link className="underline" href={consoleRoutes.record(rec.id)} target="_blank" rel="noreferrer">
                {rec.label ?? rec.name ?? rec.id}
              </Link>
            ) : typeof item === "object" ? JSON.stringify(item) : String(item)}
          </span>
        );
      })}
      {more}
    </>
  );
}

/** A warning a write answers before saving (§29 "Warnings before a save"). */
export type SaveWarning = { code: string; field: string | null; message: string; links?: { id: string; label: string }[]; needs_accepting: boolean };

/** The codes a save must send in `accept_warnings`, or it answers 409 warnings_not_accepted. */
export const codesToAccept = (warnings: SaveWarning[] = []) => warnings.filter((w) => w.needs_accepting).map((w) => w.code);

/** A write's body plus `accept_warnings`, sent only when there is something to accept. */
export const withAccepted = <T extends object>(body: T, codes: string[]) => (codes.length ? { ...body, accept_warnings: codes } : body);

export function WarningList({ warnings, className }: { warnings?: SaveWarning[]; className?: string }) {
  if (!warnings?.length) return null;
  return (
    <ul role="note" aria-label="Warnings" className={cn("flex flex-col gap-1 notice-warn p-3 text-note", className)}>
      {warnings.map((w) => (
        <li key={`${w.code}/${w.field ?? ""}`}>
          {w.needs_accepting ? "Warning" : "Note"}: {w.message}
          {w.links?.map((l) => (
            <Link key={l.id} className="ml-2 underline" href={consoleRoutes.record(l.id)} target="_blank" rel="noreferrer">
              {l.label}
            </Link>
          ))}
        </li>
      ))}
    </ul>
  );
}

/** What else a write does, from its preview answer (admin notes N17). */
export type Effect = { code: string; message: string; links?: { id: string; label: string }[] };

/** The preview's `effects`: what else the change does, in the server's words. */
export function EffectList({ effects }: { effects: Effect[] }) {
  if (!effects.length) return null;
  return (
    <ul aria-label="What else happens" className="mt-2 list-disc pl-5">
      {effects.map((e) => (
        <li key={e.code}>
          {e.message}
          {e.links?.map((l) => (
            <Link key={l.id} className="ml-2 underline" href={consoleRoutes.record(l.id)} target="_blank" rel="noreferrer">
              {l.label}
            </Link>
          ))}
        </li>
      ))}
    </ul>
  );
}

/** "a, b, c, d, e and 120 more": a long list of IDs stays readable. */
export const shortList = (items: string[], shown = 5) => items.slice(0, shown).join(", ") + (items.length > shown ? ` and ${items.length - shown} more` : "");

/** One step of a page's trail; a step without `href` is plain text (a group, or the page itself). */
export type Crumb = { label: string; href?: string };

/** "Dashboard › People and offices › Person › Hibi Eden": every console page's trail (admin notes, guideline 2). */
export function Crumbs({ items }: { items: Crumb[] }) {
  const all = [{ label: "Dashboard", href: "/admin" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className="text-row-meta text-muted-foreground">
      <ol className="flex flex-wrap gap-1">
        {all.map((c, i) => (
          <li key={i} className="flex gap-1" aria-current={i === all.length - 1 ? "page" : undefined}>
            {i > 0 && <span aria-hidden>›</span>}
            {c.href && i < all.length - 1 ? (
              <Link href={c.href} className="underline-offset-4 hover:underline">
                {c.label}
              </Link>
            ) : (
              <span>{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The group and kind steps of a trail: "People and offices › Person". The kind leads back to its list as it was left. */
export function kindCrumbs(kinds: KindSpec[] | undefined, code: string): Crumb[] {
  const group = categoryOf(code);
  return [...(group ? [{ label: group.title }] : []), { label: splitLabel(kindLabel(kinds, code)).name, href: lastList(kindHref(code)) }];
}

/** With more pages than this, the page number is a box to type in. */
const JUMP_FROM = 3;

/** The page typed in the box, kept within the pages there are; null when it is not a number. */
function pageTyped(text: string, pages: number): number | null {
  const n = /^\d+$/.test(text.trim()) ? Number(text) : 0;
  return n < 1 ? null : Math.min(n, pages);
}

/** Under a table: which rows are shown, how many at a time (with `sizes`), and Previous / Next when there is more than one page. */
export function Pager({
  page,
  size,
  shown,
  total,
  noun,
  onPage,
  sizes,
  onSize,
}: {
  page: number;
  size: number;
  shown: number;
  total: string | number;
  noun: string;
  onPage: (page: number) => void;
  sizes?: number[];
  onSize?: (size: number) => void;
}) {
  const sizeId = useId();
  const first = (page - 1) * size + 1;
  const pages = typeof total === "number" ? Math.max(1, Math.ceil(total / size)) : Math.max(1, Math.ceil(parseInt(total.replace(/\D/g, ""), 10) / size));
  return (
    <nav aria-label={`Pages of ${noun}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p role="status" className="text-row-meta text-muted-foreground">
        {first.toLocaleString("en-IN")}–{(first + shown - 1).toLocaleString("en-IN")} of {typeof total === "number" ? total.toLocaleString("en-IN") : total} {noun}
      </p>
      {sizes && onSize && (
        <div className="flex items-center gap-2 text-row-meta text-muted-foreground md:ml-auto">
          <label htmlFor={sizeId}>Rows per page</label>
          <Picker
            id={sizeId}
            pill
            value={String(size)}
            onChange={(v) => {
              const next = Number(v);
              onSize(next);
              onPage(Math.floor((first - 1) / next) + 1); // the page that holds the first row now shown
            }}
            options={sizes.map((n) => ({ value: String(n), label: String(n) }))}
          />
        </div>
      )}
      {pages > 1 && (
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          {pages > JUMP_FROM ? (
            <form
              className="flex items-center gap-1.5 text-row-meta text-muted-foreground"
              onSubmit={(e) => {
                e.preventDefault();
                const next = pageTyped(String(new FormData(e.currentTarget).get("page")), pages);
                if (next && next !== page) onPage(next);
              }}
            >
              <label htmlFor={`${sizeId}-page`}>Page</label>
              {/* A new page fills the box afresh. */}
              <input key={page} id={`${sizeId}-page`} name="page" inputMode="numeric" autoComplete="off" title="Type a page and press Enter" defaultValue={page} onFocus={(e) => e.target.select()} className={cn(inputClass, "w-14 px-1 text-center text-note")} />
              of {pages.toLocaleString("en-IN")}
            </form>
          ) : (
            <span className="text-row-meta text-muted-foreground">
              Page {page} of {pages}
            </span>
          )}
          <Button type="button" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </nav>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-note text-muted-foreground">
      <Loader2Icon aria-hidden className="size-4 animate-spin motion-reduce:hidden" />
      {label}
    </p>
  );
}

/** `aria-describedby` for a control inside Labelled: its hint and its problem, when it has them. */
export const describedBy = (id: string, hint: unknown, error: unknown) => [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

/** A labelled control with its hint and problem under it; a plain box is tied to both, so a screen reader says them. */
export function Labelled({ id, label, hint, error, children }: { id: string; label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-row-title font-bold">
        {label}
      </label>
      {isValidElement(children) && ["input", "textarea", "select"].includes(children.type as string)
        ? cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": describedBy(id, hint, error) })
        : children}
      {hint && (
        <p id={`${id}-hint`} className="text-row-meta text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-row-meta text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** A status in one or two words. Green: done. Yellow: waiting for someone. Grey: nothing to do. Pink outline: taken away or failed. */
export function Badge({ tone, children }: { tone: "ok" | "warn" | "muted" | "bad"; children: ReactNode }) {
  const tones = {
    ok: "border-transparent bg-badge-done-bg text-badge-done-fg",
    warn: "border-transparent bg-verify",
    muted: "border-transparent bg-secondary text-muted-foreground",
    bad: "border-destructive bg-card text-destructive",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-xs border px-1.5 text-row-meta font-bold whitespace-nowrap", tones[tone])}>{children}</span>;
}

export const REASON_MAX = 1000;

/**
 * "Every write needs a reason" (§9), with a preview and a second confirmation (admin notes N17): a reason box and an
 * optional cascade choice; "Preview" runs `onPreview` (the same request with ?check=1: the server checks it and
 * saves nothing) and shows `effect`; then staff confirm, which runs `onSubmit`. A `danger` change (it takes something
 * away or cannot be undone), or a warning that needs accepting, also asks for the "I have checked this change" tick.
 */
export function ReasonAction({
  label,
  busyLabel,
  onSubmit,
  onPreview,
  effect,
  error,
  busy,
  cascade,
  danger,
  tickEach,
  onCancel,
}: {
  label: string;
  busyLabel: string;
  /** `acceptWarnings`: the codes of the preview's warnings that need accepting (the tick accepts them). */
  onSubmit: (reason: string, acceptWarnings: string[]) => void;
  /** Resolves with the check-mode answer (its `warnings` are shown) when the server accepts the change; throws its refusal. */
  onPreview?: (reason: string) => Promise<unknown>;
  /** What the change will do, in words (shown in the preview). */
  effect: ReactNode;
  error?: unknown;
  busy: boolean;
  cascade?: { checked: boolean; onChange: (v: boolean) => void; children: string[] };
  danger?: boolean;
  /** Each warning that needs accepting has a tick of its own, instead of one tick for all. */
  tickEach?: boolean;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | undefined>();
  const [previewed, setPreviewed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<unknown>(null);
  const [ticked, setTicked] = useState(false);
  const [warnings, setWarnings] = useState<SaveWarning[]>([]);
  const [accepted, setAccepted] = useState<string[]>([]);
  const toAccept = codesToAccept(warnings);
  const each = !!tickEach && toAccept.length > 0;
  const needsTick = danger || toAccept.length > 0;
  const agreed = each ? toAccept.every((code) => accepted.includes(code)) : ticked;
  const reset = () => (setPreviewed(false), setTicked(false), setAccepted([]));
  // A save refused for new warnings goes back to the Preview step (state adjusted during render, not in an effect).
  const [seenError, setSeenError] = useState(error);
  if (error !== seenError) {
    setSeenError(error);
    if (error instanceof StaffError && error.code === "warnings_not_accepted") reset();
  }

  const preview = async () => {
    const text = reason.trim();
    if (!text) return setProblem("Give a reason: it is stored with the change.");
    if (text.length > REASON_MAX) return setProblem(`At most ${REASON_MAX} characters.`);
    setProblem(undefined);
    setCheckError(null);
    if (onPreview) {
      setChecking(true);
      try {
        const answer = (await onPreview(text)) as { warnings?: SaveWarning[] } | null | undefined;
        setWarnings(answer?.warnings ?? []);
      } catch (e) {
        setCheckError(e);
        setChecking(false);
        return;
      }
      setChecking(false);
    }
    setPreviewed(true);
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!previewed) return void preview();
        if (agreed || !needsTick) onSubmit(reason.trim(), toAccept);
      }}
    >
      <Labelled id="action-reason" label="Reason (required)" error={problem}>
        <textarea id="action-reason" className={cn(inputClass, "h-20 py-2")} value={reason} onChange={(e) => (setReason(e.target.value), reset())} aria-invalid={!!problem} maxLength={REASON_MAX} />
      </Labelled>
      {cascade && (
        <label className="flex items-start gap-2 text-note">
          <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={cascade.checked} onChange={(e) => (cascade.onChange(e.target.checked), reset())} />
          <span>
            Also withdraw the records that belong to this one:
            <span className="block text-row-meta text-muted-foreground">{shortList(cascade.children)}</span>
          </span>
        </label>
      )}
      <ErrorNote error={checkError ?? error} />
      {previewed && (
        <section aria-label="Preview" className="flex flex-col gap-2 rounded-sm border border-input bg-background p-3 text-note">
          <p className="font-bold">Preview: nothing is saved yet.</p>
          <div>{effect}</div>
          <WarningList warnings={each ? warnings.filter((w) => !w.needs_accepting) : warnings} />
          {each &&
            warnings
              .filter((w) => w.needs_accepting)
              .map((w) => (
                <label key={w.code} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-foreground"
                    checked={accepted.includes(w.code)}
                    onChange={(e) => setAccepted(e.target.checked ? [...accepted, w.code] : accepted.filter((c) => c !== w.code))}
                  />
                  {w.message}
                </label>
              ))}
          {needsTick && !each && (
            <label className="flex items-center gap-2">
              <input type="checkbox" className="size-4 shrink-0 accent-foreground" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />
              {toAccept.length ? "I have read the warnings and checked this change." : "I have checked this change."}
            </label>
          )}
        </section>
      )}
      <div className="flex gap-2">
        {previewed ? (
          <Button type="submit" variant={danger ? "danger" : "default"} disabled={busy || (needsTick && !agreed)}>
            {busy ? busyLabel : `Confirm: ${label.charAt(0).toLowerCase()}${label.slice(1)}`}
          </Button>
        ) : (
          <Button type="submit" disabled={checking}>
            {checking ? "Checking…" : "Preview"}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Nothing to show yet, in words, with an optional way on. */
export function Empty({ icon: Icon, title, hint, children }: { icon?: LucideIcon; title: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-border bg-card px-4 py-8 text-center">
      {Icon && <Icon aria-hidden className="size-4 text-muted-foreground" />}
      <p className="text-row-title">{title}</p>
      {hint && <p className="max-w-lg text-note text-muted-foreground">{hint}</p>}
      {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

/**
 * A pop-up in the middle of the page; Escape or a click outside closes it unless something is being saved. `form` is
 * the wide one for a longer form: only its close button and Escape outside a box close it, so a stray click loses nothing.
 */
export function Popup({ title, description, busy, form, onClose, children }: { title: ReactNode; description: ReactNode; busy: boolean; form?: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && !busy && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-in bg-foreground/40 duration-150 fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xl animate-in duration-150 fade-in-0 motion-reduce:animate-none",
            form && "max-h-[92dvh] max-w-4xl max-sm:w-[calc(100%-1rem)]",
          )}
          onInteractOutside={(e) => form && e.preventDefault()}
          onEscapeKeyDown={(e) => form && (e.target as HTMLElement).closest?.("input, textarea") && e.preventDefault()}
        >
          <Dialog.Close asChild>
            <Button size="icon" type="button" variant="ghost" className="absolute top-2.5 right-3" aria-label="Close" disabled={busy}>
              <XIcon aria-hidden className="size-4" />
            </Button>
          </Dialog.Close>
          <div className="border-b border-border py-3 pr-14 pl-5 max-sm:pl-4">
            <Dialog.Title className="text-panel-title break-words">{title}</Dialog.Title>
            <Dialog.Description className="text-note text-muted-foreground">{description}</Dialog.Description>
          </div>
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 py-5 max-sm:px-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The small bar that floats over a table while rows are ticked. */
export function SelectionBar({ count, max, busy, onClear, children }: { count: number; max?: number; busy?: boolean; onClear: () => void; children: ReactNode }) {
  return (
    <div
      role="region"
      aria-label="Selected rows"
      className="sticky bottom-0 z-10 mx-auto flex w-fit max-w-full items-center gap-1 rounded-md border border-input bg-card py-1.5 pr-1.5 pl-4 shadow-lg"
    >
      <p role="status" className="text-note font-bold whitespace-nowrap">
        {count.toLocaleString("en-IN")} selected{max !== undefined && count > max && ` (at most ${max})`}
      </p>
      <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onClear}>
        Clear
      </Button>
      {children}
    </div>
  );
}
