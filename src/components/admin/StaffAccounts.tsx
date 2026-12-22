"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { canAdmin, staff, type StaffRole, type StaffUser } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, REASON_MAX, inputClass } from "./parts";

/** GET /users/roles: the role and state drop-downs (§28). */
type Choices = {
  roles: { code: StaffRole; label: string; description: string; national: boolean; requires_mfa: boolean }[];
  states: { code: string; label: string }[];
};
/** The national choice in GET /users/roles; a grant sends it as `state: null` (§28 "state ... leave it out (or null)"). */
const NATIONAL = "in";

function useChoices() {
  const found = useQuery({ queryKey: ["staff", "user-roles"], staleTime: Infinity, queryFn: () => staff<Choices>("users/roles") });
  const data = found.data ?? { roles: [], states: [] };
  return {
    ...data,
    error: found.error,
    roleLabel: (r: string) => data.roles.find((x) => x.code === r)?.label ?? r,
    stateLabel: (s: string | null) => data.states.find((x) => x.code === (s ?? NATIONAL))?.label ?? s ?? "National",
  };
}
type ChoiceHelpers = ReturnType<typeof useChoices>;

/** A temporary password to hand over once: 16 characters from letters and digits that are not easily confused. */
function generatePassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(16));
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
}

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Never");

type Page = { users: StaffUser[]; total: number; page: number; page_size: number; pages: number };
const STATUS: Record<string, { label: string; query?: Record<string, string> }> = {
  "": { label: "Any status" },
  active: { label: "Active", query: { active: "true" } },
  inactive: { label: "Deactivated", query: { active: "false" } },
  locked: { label: "Locked", query: { locked: "true" } },
  nomfa: { label: "2FA not set up", query: { mfa: "false" } },
};

/**
 * Staff accounts and roles (admin notes N41), admins only, on GET/POST /staff/v1/users and its account actions. The
 * list is searched and paged by the server; every change is previewed with ?check=1 (which runs the server's guards,
 * such as "the last admin") before it is confirmed.
 */
export function StaffAccounts() {
  const me = useMe();
  const choices = useChoices();
  const [filter, setFilter] = useState({ q: "", role: "", status: "" });
  const [text, setText] = useState("");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), page_size: "50", ...(filter.q && { q: filter.q }), ...(filter.role && { role: filter.role }), ...STATUS[filter.status].query });
  const users = useQuery({
    queryKey: ["staff", "users", params.toString()],
    enabled: canAdmin(me),
    placeholderData: keepPreviousData,
    queryFn: () => staff<Page>(`users?${params}`),
  });
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const change = (next: Partial<typeof filter>) => (setFilter({ ...filter, ...next }), setPage(1));

  if (!canAdmin(me)) return <p className="text-note">Staff accounts can be managed by admins only.</p>;

  const list = users.data?.users ?? [];

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Crumbs items={[{ label: "Staff accounts" }]} />
          <h1 className="text-section-title font-bold">Staff accounts</h1>
          <p className="text-note text-muted-foreground">Who can sign in to the console, and what each person may do.</p>
        </div>
        {!adding && <Button onClick={() => setAdding(true)}>+ Add account</Button>}
      </div>
      <ErrorNote error={choices.error} />
      {adding && <AddAccount choices={choices} onDone={() => setAdding(false)} />}
      <form
        role="search"
        className="grid gap-3 md:grid-cols-[1fr_12rem_12rem_auto] md:items-end"
        onSubmit={(e) => (e.preventDefault(), change({ q: text.trim() }))}
      >
        <Labelled id="acc-q" label="Username or name">
          <input id="acc-q" type="search" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} />
        </Labelled>
        <Labelled id="acc-filter-role" label="Role">
          <select id="acc-filter-role" className={inputClass} value={filter.role} onChange={(e) => change({ role: e.target.value })}>
            <option value="">Any role</option>
            {choices.roles.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled id="acc-filter-status" label="Status">
          <select id="acc-filter-status" className={inputClass} value={filter.status} onChange={(e) => change({ status: e.target.value })}>
            {Object.entries(STATUS).map(([code, s]) => (
              <option key={code} value={code}>
                {s.label}
              </option>
            ))}
          </select>
        </Labelled>
        <Button type="submit">Search</Button>
      </form>
      {users.isPending && <Loading />}
      <ErrorNote error={users.error} />
      {users.data && (
        <div className="relative overflow-x-auto">
          <table className="w-full border-collapse text-left text-note">
            <thead>
              <tr className="border-b-2 border-border text-row-meta text-muted-foreground">
                <th className="p-2">Account</th>
                <th className="p-2">Roles</th>
                <th className="p-2">Status</th>
                <th className="p-2">2FA</th>
                <th className="p-2">Last sign-in</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <AccountRow key={u.id} user={u} self={u.id === me.id} choices={choices} open={open === u.id} onToggle={() => setOpen(open === u.id ? null : u.id)} />
              ))}
            </tbody>
          </table>
          {list.length === 0 && <p className="p-2 text-note">No accounts match.</p>}
          <nav aria-label="Pages" className="flex flex-wrap items-center gap-3 p-2 text-note">
            <span>
              {users.data.total} account{users.data.total === 1 ? "" : "s"} · page {users.data.page} of {Math.max(users.data.pages, 1)}
            </span>
            <Button variant="outline" size="back" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button variant="outline" size="back" disabled={page >= users.data.pages} onClick={() => setPage(page + 1)}>
              Next
            </Button>
          </nav>
        </div>
      )}
    </section>
  );
}

function AccountRow({ user, self, choices, open, onToggle }: { user: StaffUser; self: boolean; choices: ChoiceHelpers; open: boolean; onToggle: () => void }) {
  return (
    <>
      <tr className="border-b border-border align-top">
        <td className="p-2">
          <span className="block font-bold">{user.display_name}</span>
          <span className="block text-row-meta text-muted-foreground">{user.username}</span>
        </td>
        <td className="p-2">
          {user.roles.length ? (
            user.roles.map((g) => (
              <span key={g.id} className="block">
                {choices.roleLabel(g.role)} · {choices.stateLabel(g.state)}
              </span>
            ))
          ) : (
            <span className="text-muted-foreground">No role</span>
          )}
        </td>
        <td className="p-2">
          <div className="flex flex-wrap gap-1">
            {user.is_active ? <Badge tone="ok">✓ Active</Badge> : <Badge tone="bad">Deactivated</Badge>}
            {user.locked && <Badge tone="bad">Locked</Badge>}
            {user.must_change_password && <Badge tone="muted">Temporary password</Badge>}
          </div>
        </td>
        <td className="p-2">{user.mfa_enrolled ? "Set up" : "Not set up"}</td>
        <td className="p-2">{when(user.last_sign_in_at)}</td>
        <td className="p-2">
          <Button variant="outline" size="back" aria-expanded={open} onClick={onToggle}>
            {open ? "Close" : "Manage"}
          </Button>
        </td>
      </tr>
      {open && (
        <tr className="border-b border-border">
          <td colSpan={6} className="p-2">
            <ManageAccount user={user} self={self} choices={choices} />
          </td>
        </tr>
      )}
    </>
  );
}

/** `run(reason, true)` is the ?check=1 preview: the server runs every guard and saves nothing. */
type Action = { title: string; effect: ReactNode; warning?: string; needsReason?: boolean; run: (reason: string, check: boolean) => Promise<unknown> };

function ManageAccount({ user, self, choices }: { user: StaffUser; self: boolean; choices: ChoiceHelpers }) {
  const queryClient = useQueryClient();
  const [action, setAction] = useState<Action | null>(null);
  const [password, setPassword] = useState<string | null>(null);
  const [role, setRole] = useState<StaffRole>("editor");
  const [state, setState] = useState("kl");
  const { roleLabel, stateLabel } = choices;
  const path = `users/${encodeURIComponent(user.id)}`;
  const post = (to: string, body: unknown, check: boolean) => staff(`${path}/${to}`, { method: "POST", body, check });
  const done = async () => {
    toast.success("Saved.");
    setAction(null);
    await queryClient.invalidateQueries({ queryKey: ["staff", "users"] });
  };

  const actions: Action[] = [
    user.is_active
      ? {
          title: "Deactivate",
          effect: `${user.display_name} can no longer sign in, and every open session of theirs ends at once.`,
          warning: self ? "This is your own account: the server refuses this." : undefined,
          needsReason: true,
          run: (reason, check) => post("deactivate", { reason }, check),
        }
      : { title: "Reactivate", effect: `${user.display_name} can sign in again.`, needsReason: true, run: (reason, check) => post("reactivate", { reason }, check) },
    {
      title: "Reset password",
      effect: `${user.display_name} gets a new temporary password, shown to you once, to hand over. They change it at their next sign-in; their open sessions end.`,
      run: async (_, check) => {
        const next = generatePassword();
        await post("password", { password: next }, check);
        if (!check) setPassword(next);
      },
    },
    ...(user.locked ? [{ title: "Unlock", effect: `${user.display_name} can try to sign in again at once.`, run: (_: string, check: boolean) => post("unlock", undefined, check) }] : []),
    {
      title: "Reset 2FA",
      effect: `${user.display_name} sets up two-factor sign-in again at their next sign-in (for a lost phone). Their open sessions end.`,
      run: (_, check) => post("mfa/reset", undefined, check),
    },
  ];

  return (
    <div className="flex flex-col gap-4 rounded-md border-2 border-border bg-card p-4">
      <p className="text-row-meta text-muted-foreground">Account added {when(user.created_at)}. Email {user.email_set ? "set (only a hash is stored)" : "not set"}.</p>
      {password && <OneTimePassword password={password} name={user.display_name} />}
      <div className="flex flex-col gap-2">
        <h3 className="font-bold">Roles</h3>
        {user.roles.map((g) => (
          <div key={g.id} className="flex flex-wrap items-center gap-2 text-note">
            <span>
              {roleLabel(g.role)} · {stateLabel(g.state)}
            </span>
            <Button
              variant="ghost"
              size="back"
              onClick={() =>
                setAction({
                  title: `Remove ${roleLabel(g.role).toLowerCase()} role`,
                  effect: `${user.display_name} loses the ${roleLabel(g.role).toLowerCase()} role for ${stateLabel(g.state)}.`,
                  warning: g.role === "admin" && self ? "This is your own account: the server refuses to remove your own admin role." : undefined,
                  needsReason: true,
                  run: (reason, check) => staff(`${path}/roles/${encodeURIComponent(g.id)}`, { method: "DELETE", body: { reason }, check }),
                })
              }
            >
              Remove
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap items-end gap-2">
          <RoleChoice id={`role-${user.id}`} choices={choices} role={role} state={state} onRole={setRole} onState={setState} />
          <Button
            variant="outline"
            onClick={() =>
              setAction({
                title: `Add ${roleLabel(role).toLowerCase()} role`,
                effect: `${user.display_name} gets the ${roleLabel(role).toLowerCase()} role for ${stateLabel(state)}: ${choices.roles.find((r) => r.code === role)?.description ?? ""}`,
                warning: nationalNotAllowed(choices, role, state) ? "Only the admin role can be national: choose a state." : undefined,
                needsReason: true,
                run: (reason, check) => post("roles", { role, state: state === NATIONAL ? null : state, reason }, check),
              })
            }
          >
            Add role
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button key={a.title} variant="outline" onClick={() => setAction(a)}>
            {a.title}
          </Button>
        ))}
      </div>
      {action && <Confirm key={action.title} action={action} onCancel={() => setAction(null)} onDone={done} />}
      <AccountHistory id={user.id} />
    </div>
  );
}

const nationalNotAllowed = (choices: ChoiceHelpers, role: string, state: string) => state === NATIONAL && !choices.roles.find((r) => r.code === role)?.national;

type HistoryEvent = { at: string; by: string | null; event: string; label: string; details: { reason?: { en?: string }; role?: string; state?: string | null } & Record<string, unknown> };

/** GET /users/{id}/history, read when opened: what happened to the account and which admin did it, newest first. */
function AccountHistory({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const history = useQuery({
    queryKey: ["staff", "users", id, "history"],
    enabled: open,
    queryFn: () => staff<{ total: number; events: HistoryEvent[] }>(`users/${encodeURIComponent(id)}/history`),
  });
  return (
    <details className="text-note" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-bold">Account history</summary>
      <div className="mt-2 flex flex-col gap-1">
        {history.isPending && open && <Loading />}
        <ErrorNote error={history.error} />
        {history.data?.events.length === 0 && <p>Nothing has happened to this account yet.</p>}
        {history.data && history.data.events.length > 0 && (
          <ul className="flex flex-col gap-1">
            {history.data.events.map((ev, i) => (
              <li key={`${ev.at}-${i}`}>
                <span className="text-muted-foreground">{when(ev.at)}</span> · {ev.label}
                {ev.details.role && ` (${ev.details.role}${ev.details.state ? `, ${ev.details.state}` : ""})`}
                {" · "}
                {ev.by === null ? "by the account itself" : ev.by === "system" ? "automatic" : `by ${ev.by}`}
                {ev.details.reason?.en && <span className="block text-row-meta text-muted-foreground">Reason: {ev.details.reason.en}</span>}
              </li>
            ))}
          </ul>
        )}
        {history.data && history.data.total > history.data.events.length && (
          <p className="text-row-meta text-muted-foreground">
            Showing the newest {history.data.events.length} of {history.data.total} events.
          </p>
        )}
      </div>
    </details>
  );
}

function RoleChoice({ id, choices, role, state, onRole, onState }: { id: string; choices: ChoiceHelpers; role: StaffRole; state: string; onRole: (r: StaffRole) => void; onState: (s: string) => void }) {
  return (
    <>
      <Labelled id={`${id}-role`} label="Role">
        <select id={`${id}-role`} className={inputClass} value={role} onChange={(e) => onRole(e.target.value as StaffRole)}>
          {choices.roles.map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}: {r.description}
              {r.requires_mfa ? " (needs 2FA)" : ""}
            </option>
          ))}
        </select>
      </Labelled>
      <Labelled id={`${id}-state`} label="State it covers">
        <select id={`${id}-state`} className={inputClass} value={state} onChange={(e) => onState(e.target.value)}>
          {choices.states.map((s) => (
            <option key={s.code} value={s.code}>
              {s.code === NATIONAL ? `${s.label} (admin only)` : s.label}
            </option>
          ))}
        </select>
      </Labelled>
    </>
  );
}

/** What the change will do and a reason when the API stores one; "Preview" asks the server (?check=1), then a tick and the change. */
function Confirm({ action, onCancel, onDone }: { action: Action; onCancel: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [previewed, setPreviewed] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [problem, setProblem] = useState<string>();
  return (
    <form
      className="flex flex-col gap-3 rounded-md border-2 border-foreground p-3 text-note"
      onSubmit={async (e) => {
        e.preventDefault();
        if (previewed && !ticked) return;
        if (action.needsReason && !reason.trim()) return setProblem("Give a reason: it is stored with the change.");
        setProblem(undefined);
        setBusy(true);
        setError(null);
        try {
          await action.run(reason.trim(), !previewed);
          if (previewed) onDone();
          else setPreviewed(true);
        } catch (err) {
          setError(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="font-bold">{action.title}</p>
      <p>{action.effect}</p>
      {action.warning && <p className="rounded-md bg-verify p-2">Warning: {action.warning}</p>}
      {action.needsReason && (
        <Labelled id="account-reason" label="Reason (required)" error={problem}>
          <textarea
            id="account-reason"
            className={cn(inputClass, "h-16 py-2")}
            maxLength={REASON_MAX}
            value={reason}
            onChange={(e) => (setReason(e.target.value), setPreviewed(false), setTicked(false))}
          />
        </Labelled>
      )}
      <ErrorNote error={error} />
      {previewed && (
        <section aria-label="Preview" className="flex flex-col gap-2 rounded-md bg-verify p-2">
          <p className="font-bold">Preview: the server accepts this change. Nothing is saved yet.</p>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />I have checked this change.
          </label>
        </section>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || (previewed && !ticked)}>
          {busy ? (previewed ? "Saving…" : "Checking…") : previewed ? "Confirm" : "Preview"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}


function OneTimePassword({ password, name }: { password: string; name: string }) {
  return (
    <div role="status" className="flex flex-col gap-1 rounded-md border-2 border-foreground bg-verify p-3 text-note">
      <p>
        Temporary password for {name}, shown only now. Hand it over privately; they choose their own at the next sign-in.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="rounded bg-card px-2 py-1 text-body">{password}</code>
        <Button variant="outline" size="back" onClick={() => void navigator.clipboard.writeText(password).then(() => toast.success("Copied."))}>
          Copy
        </Button>
      </div>
    </div>
  );
}

/** POST /users: username, name, email (only its hash is kept), a temporary password and the first role. */
function AddAccount({ choices, onDone }: { choices: ChoiceHelpers; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ username: "", display_name: "", email: "", password: generatePassword() });
  const [role, setRole] = useState<StaffRole>("editor");
  const [state, setState] = useState("kl");
  const [previewed, setPreviewed] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [created, setCreated] = useState<{ name: string; password: string } | null>(null);
  const reset = () => (setPreviewed(false), setTicked(false));
  const set = (k: keyof typeof form, v: string) => (setForm({ ...form, [k]: v }), reset());

  if (created) {
    return (
      <div className="flex flex-col gap-2">
        <OneTimePassword password={created.password} name={created.name} />
        <Button variant="outline" className="self-start" onClick={onDone}>
          Done
        </Button>
      </div>
    );
  }

  const missing = !form.username.trim() || !form.display_name.trim() || !form.email.trim() || !form.password;
  // The server's own rules (staff accounts API), checked here so a mistake shows before Preview.
  const badUsername = form.username.trim() !== "" && !/^[a-z][a-z0-9._-]{2,31}$/.test(form.username.trim());
  const badEmail = form.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const invalid = badUsername || badEmail;
  const nationalNonAdmin = nationalNotAllowed(choices, role, state);
  return (
    <form
      className="flex flex-col gap-4 rounded-md border-2 border-border bg-card p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (previewed && !ticked) return;
        setBusy(true);
        setError(null);
        try {
          await staff("users", {
            method: "POST",
            check: !previewed,
            body: {
              ...form,
              username: form.username.trim(),
              display_name: form.display_name.trim(),
              email: form.email.trim(),
              roles: [{ role, state: state === NATIONAL ? null : state }],
            },
          });
          if (!previewed) return setPreviewed(true);
          await queryClient.invalidateQueries({ queryKey: ["staff", "users"] });
          setCreated({ name: form.display_name.trim(), password: form.password });
        } catch (err) {
          setError(err);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="text-row-title font-bold">Add account</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <Labelled
          id="acc-username"
          label="Username (required)"
          hint="3 to 32 of a–z, 0–9, dot, underscore or hyphen, starting with a letter."
          error={badUsername ? "Use 3 to 32 small letters, digits, dots, underscores or hyphens, starting with a letter." : undefined}
        >
          <input id="acc-username" aria-invalid={badUsername} className={inputClass} autoComplete="off" placeholder="anjali.k" value={form.username} onChange={(e) => set("username", e.target.value)} />
        </Labelled>
        <Labelled id="acc-name" label="Name shown in the console (required)">
          <input id="acc-name" className={inputClass} placeholder="Anjali K." value={form.display_name} onChange={(e) => set("display_name", e.target.value)} />
        </Labelled>
        <Labelled id="acc-email" label="Email (required)" hint="Used for sign-in only; only a hash is stored." error={badEmail ? "Give an email address such as name@example.org." : undefined}>
          <input id="acc-email" aria-invalid={badEmail} type="email" className={inputClass} autoComplete="off" placeholder="name@example.org" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </Labelled>
        <Labelled id="acc-password" label="Temporary password" hint="Shown once after saving, to hand over. They change it at the first sign-in.">
          <div className="flex gap-2">
            <input id="acc-password" className={inputClass} autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} />
            <Button type="button" variant="outline" onClick={() => set("password", generatePassword())}>
              Generate
            </Button>
          </div>
        </Labelled>
        <RoleChoice id="acc" choices={choices} role={role} state={state} onRole={(r) => (setRole(r), reset())} onState={(s) => (setState(s), reset())} />
      </div>
      {nationalNonAdmin && <p className="rounded-md bg-verify p-2 text-note">Warning: only the admin role can be national. Choose a state.</p>}
      <ErrorNote error={error} />
      {previewed && (
        <section aria-label="Preview" className="rounded-md border-2 border-foreground p-3 text-note">
          <p className="font-bold">Preview: the server accepts this account. Nothing is saved yet.</p>
          <p>
            A new account <strong>{form.username.trim()}</strong> for {form.display_name.trim()}, with the {choices.roleLabel(role).toLowerCase()} role for {choices.stateLabel(state)}. They must
            change the password and set up two-factor sign-in where their role needs it.
          </p>
          <label className="mt-2 flex items-center gap-2">
            <input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />I have checked this change.
          </label>
        </section>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || missing || invalid || nationalNonAdmin || (previewed && !ticked)}>
          {busy ? (previewed ? "Adding…" : "Checking…") : previewed ? "Confirm and add account" : "Preview"}
        </Button>
        <Button type="button" variant="outline" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
