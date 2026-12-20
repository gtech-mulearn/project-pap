"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { canAdmin, staff, type StaffRole, type StaffUser } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { Badge, ErrorNote, Labelled, Loading, REASON_MAX, inputClass } from "./parts";

const ROLES: { role: StaffRole; label: string; what: string }[] = [
  { role: "extractor", label: "Extractor", what: "Checks and uploads filled data sheets." },
  { role: "checker", label: "Checker", what: "Verifies values against their sources." },
  { role: "editor", label: "Editor", what: "Adds and corrects records, withdraws and restores them." },
  { role: "admin", label: "Admin", what: "Everything, plus staff accounts and roles." },
];
const roleLabel = (r: string) => ROLES.find((x) => x.role === r)?.label ?? r;

/**
 * shortcut: the states a role can cover are listed here (only Kerala is loaded); an endpoint with state names waits
 * on admin notes A27. "" is national, which the API allows for admin only.
 */
const STATES = [
  { code: "kl", label: "Kerala" },
  { code: "", label: "National (admin only)" },
];
const stateLabel = (s: string | null) => STATES.find((x) => x.code === (s ?? ""))?.label ?? s ?? "National";

/** A temporary password to hand over once: 16 characters from letters and digits that are not easily confused. */
function generatePassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint32Array(16));
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
}

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Never");

/**
 * Staff accounts and roles (admin notes N41), admins only, on GET/POST /staff/v1/users and its account actions. The
 * API has no preview (?check=1) for account actions yet (A27), so each change shows what it will do and asks for a
 * tick before it is sent.
 */
export function StaffAccounts() {
  const me = useMe();
  const users = useQuery({ queryKey: ["staff", "users"], enabled: canAdmin(me), queryFn: () => staff<{ users: StaffUser[] }>("users") });
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  if (!canAdmin(me)) return <p className="text-note">Staff accounts can be managed by admins only.</p>;

  const list = users.data?.users ?? [];
  const activeAdmins = list.filter((u) => u.is_active && u.roles.some((g) => g.role === "admin")).length;

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-section-title font-bold">Staff accounts</h1>
          <p className="text-note text-muted-foreground">Who can sign in to the console, and what each person may do.</p>
        </div>
        {!adding && <Button onClick={() => setAdding(true)}>+ Add account</Button>}
      </div>
      {adding && <AddAccount onDone={() => setAdding(false)} />}
      {users.isPending && <Loading />}
      <ErrorNote error={users.error} />
      {users.data && (
        <div className="overflow-x-auto">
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
                <AccountRow key={u.id} user={u} self={u.id === me.id} lastAdmin={activeAdmins <= 1} open={open === u.id} onToggle={() => setOpen(open === u.id ? null : u.id)} />
              ))}
            </tbody>
          </table>
          {list.length === 0 && <p className="p-2 text-note">No accounts yet.</p>}
        </div>
      )}
    </section>
  );
}

function AccountRow({ user, self, lastAdmin, open, onToggle }: { user: StaffUser; self: boolean; lastAdmin: boolean; open: boolean; onToggle: () => void }) {
  return (
    <>
      <tr className="border-b border-border align-top">
        <td className="p-2">
          <span className="block font-bold">{user.display_name}</span>
          <span className="block text-row-meta text-muted-foreground">{user.username}</span>
        </td>
        <td className="p-2">
          {user.roles.length ? user.roles.map((g) => <span key={g.id} className="block">{roleLabel(g.role)} · {stateLabel(g.state)}</span>) : <span className="text-muted-foreground">No role</span>}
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
            <ManageAccount user={user} self={self} lastAdmin={lastAdmin} />
          </td>
        </tr>
      )}
    </>
  );
}

type Action = { title: string; effect: ReactNode; warning?: string; needsReason?: boolean; run: (reason: string) => Promise<unknown> };

function ManageAccount({ user, self, lastAdmin }: { user: StaffUser; self: boolean; lastAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [action, setAction] = useState<Action | null>(null);
  const [password, setPassword] = useState<string | null>(null);
  const [role, setRole] = useState<StaffRole>("editor");
  const [state, setState] = useState("kl");
  const path = `users/${encodeURIComponent(user.id)}`;
  const isAdmin = user.roles.some((g) => g.role === "admin");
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
          warning: self ? "This is your own account: you will be signed out." : isAdmin && lastAdmin ? "This is the last active admin." : undefined,
          needsReason: true,
          run: (reason) => staff(`${path}/deactivate`, { method: "POST", body: { reason } }),
        }
      : { title: "Reactivate", effect: `${user.display_name} can sign in again.`, needsReason: true, run: (reason) => staff(`${path}/reactivate`, { method: "POST", body: { reason } }) },
    {
      title: "Reset password",
      effect: `${user.display_name} gets a new temporary password, shown to you once, to hand over. They change it at their next sign-in; their open sessions end.`,
      run: async () => {
        const next = generatePassword();
        await staff(`${path}/password`, { method: "POST", body: { password: next } });
        setPassword(next);
      },
    },
    ...(user.locked ? [{ title: "Unlock", effect: `${user.display_name} can try to sign in again at once.`, run: () => staff(`${path}/unlock`, { method: "POST" }) }] : []),
    {
      title: "Reset 2FA",
      effect: `${user.display_name} sets up two-factor sign-in again at their next sign-in (for a lost phone). Their open sessions end.`,
      run: () => staff(`${path}/mfa/reset`, { method: "POST" }),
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
                  warning:
                    g.role === "admin" && lastAdmin
                      ? "This is the last active admin: the server refuses to remove it."
                      : g.role === "admin" && self
                        ? "This is your own account: you lose access to staff accounts and roles at once."
                        : undefined,
                  needsReason: true,
                  run: (reason) => staff(`${path}/roles/${encodeURIComponent(g.id)}`, { method: "DELETE", body: { reason } }),
                })
              }
            >
              Remove
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap items-end gap-2">
          <RoleChoice id={`role-${user.id}`} role={role} state={state} onRole={setRole} onState={setState} />
          <Button
            variant="outline"
            onClick={() =>
              setAction({
                title: `Add ${roleLabel(role).toLowerCase()} role`,
                effect: `${user.display_name} gets the ${roleLabel(role).toLowerCase()} role for ${stateLabel(state)}: ${ROLES.find((r) => r.role === role)?.what}`,
                warning: !state && role !== "admin" ? "Only the admin role can be national: choose a state." : undefined,
                needsReason: true,
                run: (reason) => staff(`${path}/roles`, { method: "POST", body: { role, state: state || null, reason } }),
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
    </div>
  );
}

function RoleChoice({ id, role, state, onRole, onState }: { id: string; role: StaffRole; state: string; onRole: (r: StaffRole) => void; onState: (s: string) => void }) {
  return (
    <>
      <Labelled id={`${id}-role`} label="Role">
        <select id={`${id}-role`} className={inputClass} value={role} onChange={(e) => onRole(e.target.value as StaffRole)}>
          {ROLES.map((r) => (
            <option key={r.role} value={r.role}>
              {r.label}: {r.what}
            </option>
          ))}
        </select>
      </Labelled>
      <Labelled id={`${id}-state`} label="State it covers">
        <select id={`${id}-state`} className={inputClass} value={state} onChange={(e) => onState(e.target.value)}>
          {STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.label}
            </option>
          ))}
        </select>
      </Labelled>
    </>
  );
}

/** What the change will do, a warning if any, a reason when the API stores one, a tick, then the change. */
function Confirm({ action, onCancel, onDone }: { action: Action; onCancel: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [ticked, setTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [problem, setProblem] = useState<string>();
  return (
    <form
      className="flex flex-col gap-3 rounded-md border-2 border-foreground p-3 text-note"
      onSubmit={async (e) => {
        e.preventDefault();
        if (action.needsReason && !reason.trim()) return setProblem("Give a reason: it is stored with the change.");
        setProblem(undefined);
        setBusy(true);
        setError(null);
        try {
          await action.run(reason.trim());
          onDone();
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
          <textarea id="account-reason" className={cn(inputClass, "h-16 py-2")} maxLength={REASON_MAX} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Labelled>
      )}
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />I have checked this change.
      </label>
      <ErrorNote error={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !ticked}>
          {busy ? "Saving…" : "Confirm"}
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
function AddAccount({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ username: "", display_name: "", email: "", password: generatePassword() });
  const [role, setRole] = useState<StaffRole>("editor");
  const [state, setState] = useState("kl");
  const [ticked, setTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [created, setCreated] = useState<{ name: string; password: string } | null>(null);
  const set = (k: keyof typeof form, v: string) => (setForm({ ...form, [k]: v }), setTicked(false));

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
  // The server's own rules (staff accounts API), checked here so a mistake shows before Confirm.
  const badUsername = form.username.trim() !== "" && !/^[a-z][a-z0-9._-]{2,31}$/.test(form.username.trim());
  const badEmail = form.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const invalid = badUsername || badEmail;
  const nationalNonAdmin = !state && role !== "admin";
  return (
    <form
      className="flex flex-col gap-4 rounded-md border-2 border-border bg-card p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await staff("users", {
            method: "POST",
            body: { ...form, username: form.username.trim(), display_name: form.display_name.trim(), email: form.email.trim(), roles: [{ role, state: state || null }] },
          });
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
        <RoleChoice id="acc" role={role} state={state} onRole={(r) => (setRole(r), setTicked(false))} onState={(s) => (setState(s), setTicked(false))} />
      </div>
      {nationalNonAdmin && <p className="rounded-md bg-verify p-2 text-note">Warning: only the admin role can be national. Choose a state.</p>}
      {!missing && !invalid && (
        <section aria-label="Preview" className="rounded-md border-2 border-foreground p-3 text-note">
          <p className="font-bold">Preview: nothing is saved yet.</p>
          <p>
            A new account <strong>{form.username.trim()}</strong> for {form.display_name.trim()}, with the {roleLabel(role).toLowerCase()} role for {stateLabel(state)}. They must change the
            password and set up two-factor sign-in where their role needs it.
          </p>
          <label className="mt-2 flex items-center gap-2">
            <input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} />I have checked this change.
          </label>
        </section>
      )}
      <ErrorNote error={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || missing || invalid || !ticked || nationalNonAdmin}>
          {busy ? "Adding…" : "Confirm and add account"}
        </Button>
        <Button type="button" variant="outline" onClick={onDone} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
