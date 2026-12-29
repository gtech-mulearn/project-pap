"use client";

import { keepPreviousData, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, KeyRoundIcon, LockOpenIcon, PlusIcon, RefreshCwIcon, SearchIcon, SmartphoneIcon, UserCheckIcon, UserXIcon, UsersIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { canAdmin, staff, type StaffGrant, type StaffRole, type StaffUser } from "@/lib/staff/client";
import { useMe } from "./AdminShell";
import { initials } from "./ConsoleTopBar";
import { DataTable, WIDE, rowClick } from "./DataTable";
import { ROW_CHOICES, setRows, useMenuState } from "./menuState";
import { Picker } from "./Picker";
import { Badge, Crumbs, ErrorNote, Labelled, Loading, Pager, Popup, REASON_MAX, inputClass } from "./parts";

/** GET /users/roles: the role and state choices (§28). */
type RoleInfo = { code: StaffRole; label: string; description: string; national: boolean; requires_mfa: boolean };
type Choices = { roles: RoleInfo[]; states: { code: string; label: string }[] };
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
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "Never");

/** Two-factor sign-in of an account: set up, missing although one of its roles needs it, or not needed. */
export function twoFactor(user: Pick<StaffUser, "mfa_enrolled" | "roles">, roles: Pick<RoleInfo, "code" | "requires_mfa">[]): "on" | "missing" | "optional" {
  if (user.mfa_enrolled) return "on";
  return user.roles.some((g) => roles.find((r) => r.code === g.role)?.requires_mfa) ? "missing" : "optional";
}

/** The states a role may cover: only a role marked `national` may cover the whole country. */
export function statesFor(role: string, { roles, states }: Choices): Choices["states"] {
  return roles.find((r) => r.code === role)?.national ? states : states.filter((s) => s.code !== NATIONAL);
}

export type AccountFilters = { q: string; role: string; status: string; page: number };
const href = ({ q, role, status, page }: AccountFilters, user?: string) => {
  const p = new URLSearchParams({ ...(q && { q }), ...(role && { role }), ...(status && { status }), ...(page > 1 && { page: String(page) }), ...(user && { user }) });
  return `/admin/accounts${p.size ? `?${p}` : ""}`;
};

type UserPage = { users: StaffUser[]; total: number; page: number; page_size: number; pages: number };
const STATUS: Record<string, { label: string; query?: Record<string, string> }> = {
  "": { label: "All" },
  active: { label: "Active", query: { active: "true" } },
  inactive: { label: "Deactivated", query: { active: "false" } },
  locked: { label: "Locked", query: { locked: "true" } },
  nomfa: { label: "2FA not set up", query: { mfa: "false" } },
};
const listPath = ({ q, role, status, page }: AccountFilters, size: number) =>
  `users?${new URLSearchParams({ page: String(page), page_size: String(size), ...(q && { q }), ...(role && { role }), ...STATUS[status]?.query })}`;

/**
 * Staff accounts and roles (admin notes N41), admins only, on GET/POST /staff/v1/users and its account actions. The
 * list is searched and paged by the server; an account opens on its own page. Every change is previewed with ?check=1
 * (which runs the server's guards, such as "the last admin") before it is confirmed.
 */
export function StaffAccounts({ filters, user }: { filters: AccountFilters; user?: string }) {
  const me = useMe();
  if (!canAdmin(me)) return <p className="text-note">Staff accounts can be managed by admins only.</p>;
  return user ? <AccountPage id={user} back={href(filters)} /> : <AccountList filters={filters} />;
}

function StatusTabs({ filters }: { filters: AccountFilters }) {
  const codes = Object.keys(STATUS);
  const counts = useQueries({
    queries: codes.map((status) => {
      const path = listPath({ ...filters, status, page: 1 }, 1);
      return { queryKey: ["staff", "users", "count", path], queryFn: () => staff<UserPage>(path) };
    }),
  });
  return (
    <nav aria-label="Status">
      <ul className="flex flex-wrap gap-2">
        {codes.map((code, i) => {
          const current = code === filters.status;
          const count = counts[i].data?.total;
          return (
            <li key={code}>
              <Link
                href={href({ ...filters, status: code, page: 1 })}
                aria-current={current ? "page" : undefined}
                className={cn("inline-flex h-10 items-center gap-2 rounded-full border-2 border-border px-4 text-note font-bold whitespace-nowrap", current ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}
              >
                {STATUS[code].label}
                {count !== undefined && <span className={cn("font-normal tabular-nums", !current && "text-muted-foreground")}>{count.toLocaleString("en-IN")}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function AccountList({ filters }: { filters: AccountFilters }) {
  const me = useMe();
  const router = useRouter();
  const choices = useChoices();
  const { rows: size } = useMenuState();
  const [typed, setTyped] = useState(filters.q);
  const [adding, setAdding] = useState(false);
  const go = (next: Partial<AccountFilters>) => router.push(href({ ...filters, page: 1, ...next }));
  const path = listPath(filters, size);
  const users = useQuery({ queryKey: ["staff", "users", "list", path], placeholderData: keepPreviousData, queryFn: () => staff<UserPage>(path) });
  const list = users.data?.users ?? [];
  const total = users.data?.total ?? 0;
  const filtered = !!(filters.q || filters.role || filters.status);
  // An old link, or bigger pages: go to the last page there is.
  const last = Math.max(1, Math.ceil(total / size));
  const past = users.data && !users.isPlaceholderData && filters.page > last ? href({ ...filters, page: last }) : null;
  useEffect(() => {
    if (past) router.replace(past);
  }, [past, router]);

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Crumbs items={[{ label: "Staff accounts" }]} />
          <h1 className="mt-1 text-district-name">Staff accounts</h1>
          <p className="text-note text-muted-foreground">Who can sign in to the console, and what each person may do.</p>
        </div>
        <Button size="back" className="h-10 gap-2 px-4" onClick={() => setAdding(true)} disabled={choices.roles.length === 0}>
          <PlusIcon aria-hidden className="size-4" />
          Add account
        </Button>
      </div>
      <ErrorNote error={choices.error} />
      {adding && <AddAccount choices={choices} onClose={() => setAdding(false)} />}
      <StatusTabs filters={filters} />
      <div className="flex flex-wrap items-center gap-2">
        <form role="search" className="relative w-full sm:w-72" onSubmit={(e) => (e.preventDefault(), go({ q: typed.trim() }))}>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-3 left-4 size-4 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search accounts by name or username"
            placeholder="Search a name, then Enter"
            className={cn(inputClass, "rounded-full pl-10 text-note focus-visible:-outline-offset-2")}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              if (!e.target.value && filters.q) go({ q: "" }); // the box's own clear button
            }}
          />
        </form>
        <Picker label="Role" pill value={filters.role} onChange={(role) => go({ role })} options={[{ value: "", label: "Every role" }, ...choices.roles.map((r) => ({ value: r.code as string, label: r.label }))]} />
      </div>
      {users.isPending && <Loading />}
      <ErrorNote error={users.error} />
      {users.data && total === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-md border-2 border-border bg-card px-5 py-12 text-center">
          <UsersIcon aria-hidden className="size-8 text-muted-foreground" />
          <p className="text-brand">No accounts match</p>
          <p className="text-note text-muted-foreground">Try another name, role or status.</p>
          {filtered && (
            <Button variant="outline" size="back" className="mt-2 h-10 px-4" onClick={() => (setTyped(""), router.push("/admin/accounts"))}>
              Show all accounts
            </Button>
          )}
        </div>
      )}
      {list.length > 0 && (
        <DataTable
          busy={users.isPlaceholderData}
          footer={<Pager page={filters.page} size={size} shown={list.length} total={total} noun={total === 1 ? "account" : "accounts"} onPage={(page) => router.push(href({ ...filters, page }))} sizes={ROW_CHOICES} onSize={setRows} />}
        >
          <thead>
            <tr>
              <th scope="col">Account</th>
              <th scope="col" className={WIDE}>
                Roles
              </th>
              <th scope="col">Status</th>
              <th scope="col" className={WIDE}>
                2FA
              </th>
              <th scope="col" className={WIDE}>
                Last sign-in
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => {
              const link = href(filters, u.id);
              return (
                <tr key={u.id} className="cursor-pointer" onClick={rowClick(() => router.push(link))}>
                  <td>
                    <span className="flex items-center gap-3">
                      <Avatar user={u} />
                      <span className="min-w-0">
                        <Link href={link} className="font-bold break-words underline-offset-4 hover:underline">
                          {u.display_name}
                        </Link>
                        {u.id === me.id && <span className="text-muted-foreground"> (you)</span>}
                        <span className="block text-row-meta break-all text-muted-foreground">{u.username}</span>
                        <span className="mt-1 block md:hidden">
                          <RoleChips roles={u.roles} choices={choices} />
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className={WIDE}>
                    <RoleChips roles={u.roles} choices={choices} />
                  </td>
                  <td>
                    <StatusBadges user={u} />
                  </td>
                  <td className={cn(WIDE, "whitespace-nowrap")}>
                    <TwoFactor user={u} choices={choices} />
                  </td>
                  <td className={cn(WIDE, "whitespace-nowrap text-muted-foreground")} title={when(u.last_sign_in_at)}>
                    {day(u.last_sign_in_at)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </section>
  );
}

function Avatar({ user, large }: { user: StaffUser; large?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full border-2 border-border font-bold", large ? "size-14 text-brand" : "size-9 text-row-meta", user.is_active ? "bg-secondary" : "bg-background text-muted-foreground")}
    >
      {initials(user.display_name)}
    </span>
  );
}

function RoleChips({ roles, choices }: { roles: StaffGrant[]; choices: ChoiceHelpers }) {
  if (roles.length === 0) return <span className="text-muted-foreground">No role</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {roles.map((g) => (
        <span key={g.id} className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-0.5 text-row-meta whitespace-nowrap">
          <strong>{choices.roleLabel(g.role)}</strong> {choices.stateLabel(g.state)}
        </span>
      ))}
    </span>
  );
}

function StatusBadges({ user }: { user: StaffUser }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {user.is_active ? <Badge tone="ok">Active</Badge> : <Badge tone="muted">Deactivated</Badge>}
      {user.locked && <Badge tone="bad">Locked</Badge>}
      {user.is_active && user.must_change_password && <Badge tone="warn">Temporary password</Badge>}
    </span>
  );
}

function TwoFactor({ user, choices }: { user: StaffUser; choices: ChoiceHelpers }) {
  const state = twoFactor(user, choices.roles);
  if (state === "on") return <>✓ Set up</>;
  if (state === "missing") return <Badge tone="warn">Not set up yet</Badge>;
  return <span className="text-muted-foreground">Not needed</span>;
}

/** `run(reason, true)` is the ?check=1 preview: the server runs every guard and saves nothing. */
type Action = { title: string; confirm: string; effect: ReactNode; warning?: string; needsReason?: boolean; run: (reason: string, check: boolean) => Promise<unknown> };

function AccountPage({ id, back }: { id: string; back: string }) {
  const me = useMe();
  const choices = useChoices();
  const queryClient = useQueryClient();
  const path = `users/${encodeURIComponent(id)}`;
  const account = useQuery({ queryKey: ["staff", "users", "one", id], queryFn: () => staff<StaffUser>(path) });
  const [action, setAction] = useState<Action | null>(null);
  const [addingRole, setAddingRole] = useState(false);
  const [password, setPassword] = useState<string | null>(null);
  const user = account.data;
  const self = id === me.id;
  const post = (to: string, body: unknown, check: boolean) => staff(`${path}/${to}`, { method: "POST", body, check });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["staff", "users"] });
  const done = () => {
    toast.success("Saved.");
    setAction(null);
    setAddingRole(false);
    void refresh();
  };

  if (!user)
    return (
      <section className="flex flex-col gap-5">
        <Crumbs items={[{ label: "Staff accounts", href: back }, { label: "Account" }]} />
        {account.isPending && <Loading />}
        <ErrorNote error={account.error} />
      </section>
    );

  const name = user.display_name;
  const signsYouOut = self ? "This is your own account: you will be signed out." : undefined;
  const removeRole = (g: StaffGrant): Action => {
    const role = choices.roleLabel(g.role).toLowerCase();
    return {
      title: `Remove the ${role} role`,
      confirm: "Remove role",
      effect: `${name} loses the ${role} role for ${choices.stateLabel(g.state)}.`,
      needsReason: true,
      run: (reason, check) => staff(`${path}/roles/${encodeURIComponent(g.id)}`, { method: "DELETE", body: { reason }, check }),
    };
  };
  const resetPassword = (): Action => {
    const next = generatePassword();
    return {
      title: "Reset password",
      confirm: "Reset password",
      effect: `${name} gets a new temporary password. You see it once, to hand over. They choose their own at the next sign-in, and any open session of theirs ends.`,
      warning: signsYouOut,
      run: async (_, check) => {
        await post("password", { password: next }, check);
        if (!check) setPassword(next);
      },
    };
  };

  return (
    <section className="flex flex-col gap-5">
      <div>
        <Crumbs items={[{ label: "Staff accounts", href: back }, { label: name }]} />
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <Avatar user={user} large />
          <div className="min-w-0">
            <h1 className="text-district-name break-words">
              {name}
              {self && <span className="text-note font-normal text-muted-foreground"> (you)</span>}
            </h1>
            <p className="flex flex-wrap items-center gap-2 text-note text-muted-foreground">
              {user.username} <StatusBadges user={user} />
            </p>
          </div>
        </div>
      </div>
      <ErrorNote error={choices.error} />
      <div className="grid items-start gap-5 desk:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="rounded-md border-2 border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-brand">Roles</h2>
              <Button variant="outline" size="back" className="h-9 gap-2 px-4" onClick={() => setAddingRole(true)} disabled={!user.is_active || choices.roles.length === 0}>
                <PlusIcon aria-hidden className="size-4" />
                Add role
              </Button>
            </div>
            {!user.is_active && <p className="mt-2 text-row-meta text-muted-foreground">Reactivate the account before you add a role.</p>}
            {user.roles.length === 0 ? (
              <p className="mt-3 text-note text-muted-foreground">No role yet. Without one, {self ? "you" : name} can sign in but do nothing.</p>
            ) : (
              <ul className="mt-3 divide-y-2 divide-line">
                {user.roles.map((g) => (
                  <li key={g.id} className="flex items-center justify-between gap-3 py-3 last:pb-0">
                    <div className="min-w-0 text-note">
                      <p>
                        <strong>{choices.roleLabel(g.role)}</strong> · {choices.stateLabel(g.state)}
                      </p>
                      <p className="text-row-meta text-muted-foreground">{choices.roles.find((r) => r.code === g.role)?.description}</p>
                    </div>
                    {self && g.role === "admin" ? (
                      <span className="max-w-40 text-right text-row-meta text-muted-foreground">Only another admin can remove this</span>
                    ) : (
                      <Button variant="outline" size="back" className="h-9 px-4" aria-label={`Remove the ${choices.roleLabel(g.role)} role, ${choices.stateLabel(g.state)}`} onClick={() => setAction(removeRole(g))}>
                        Remove
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <AccountHistory id={id} choices={choices} />
        </div>
        <div className="order-first flex flex-col gap-5 desk:order-none">
          <section className="rounded-md border-2 border-border bg-card p-5 text-note">
            <h2 className="text-brand">Sign-in</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 [&>dd]:text-right [&>dt]:text-muted-foreground">
              <dt>Last sign-in</dt>
              <dd>{when(user.last_sign_in_at)}</dd>
              <dt>2FA</dt>
              <dd>
                <TwoFactor user={user} choices={choices} />
              </dd>
              <dt>Email</dt>
              <dd>{user.email_set ? "✓ Set" : "Not set"}</dd>
              <dt>Added on</dt>
              <dd>{day(user.created_at)}</dd>
              {user.deactivated_at && (
                <>
                  <dt>Deactivated on</dt>
                  <dd>{day(user.deactivated_at)}</dd>
                </>
              )}
            </dl>
          </section>
          <section className="rounded-md border-2 border-border bg-card p-5">
            <h2 className="text-brand">Account actions</h2>
            <ul className="mt-1 divide-y-2 divide-line">
              {user.locked && (
                <ActionRow
                  icon={LockOpenIcon}
                  title="Unlock"
                  hint="Locked after too many wrong passwords."
                  onClick={() => setAction({ title: "Unlock the account", confirm: "Unlock", effect: `${name} can try to sign in again at once.`, run: (_, check) => post("unlock", undefined, check) })}
                />
              )}
              <ActionRow icon={KeyRoundIcon} title="Reset password" hint="For a forgotten password." onClick={() => setAction(resetPassword())} />
              <ActionRow
                icon={SmartphoneIcon}
                title="Reset 2FA"
                hint="For a lost or changed phone."
                onClick={() =>
                  setAction({
                    title: "Reset 2FA",
                    confirm: "Reset 2FA",
                    effect: `Two-factor sign-in is turned off for ${name}, and any open session of theirs ends. If their role needs it, they set it up again at the next sign-in.`,
                    warning: signsYouOut,
                    run: (_, check) => post("mfa/reset", undefined, check),
                  })
                }
              />
              {user.is_active ? (
                <ActionRow
                  icon={UserXIcon}
                  title="Deactivate"
                  hint={self ? "You cannot deactivate your own account." : "For someone who left the team."}
                  danger
                  disabled={self}
                  onClick={() =>
                    setAction({
                      title: "Deactivate the account",
                      confirm: "Deactivate",
                      effect: `${name} can no longer sign in, and any open session of theirs ends at once. Their past work stays, and you can reactivate the account later.`,
                      needsReason: true,
                      run: (reason, check) => post("deactivate", { reason }, check),
                    })
                  }
                />
              ) : (
                <ActionRow
                  icon={UserCheckIcon}
                  title="Reactivate"
                  hint="Let this person sign in again."
                  onClick={() => setAction({ title: "Reactivate the account", confirm: "Reactivate", effect: `${name} can sign in again.`, needsReason: true, run: (reason, check) => post("reactivate", { reason }, check) })}
                />
              )}
            </ul>
          </section>
        </div>
      </div>
      {action && <ActionPopup action={action} onClose={() => setAction(null)} onDone={done} />}
      {addingRole && <AddRole user={user} choices={choices} onClose={() => setAddingRole(false)} onDone={done} run={(body, check) => post("roles", body, check)} />}
      {password && <PasswordPopup title="Password reset" password={password} name={name} onDone={() => setPassword(null)} />}
    </section>
  );
}

function ActionRow({ icon: Icon, title, hint, danger, disabled, onClick }: { icon: LucideIcon; title: string; hint: string; danger?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <li className="py-1.5 last:pb-0">
      <button type="button" disabled={disabled} onClick={onClick} className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent">
        <Icon aria-hidden className={cn("size-5 shrink-0", danger && "text-destructive")} />
        <span>
          <span className={cn("block text-note font-bold", danger && "text-destructive")}>{title}</span>
          <span className="block text-row-meta text-muted-foreground">{hint}</span>
        </span>
      </button>
    </li>
  );
}

/** Preview (?check=1), a tick, then the change. `reset` puts it back to Preview after the form changes. */
function useTwoSteps(run: (check: boolean) => Promise<unknown>, onSaved: () => void) {
  const [previewed, setPreviewed] = useState(false);
  const [ticked, setTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  return {
    previewed,
    ticked,
    setTicked,
    busy,
    error,
    reset: () => (setPreviewed(false), setTicked(false), setError(null)),
    submit: async () => {
      if (busy || (previewed && !ticked)) return;
      setBusy(true);
      setError(null);
      try {
        await run(!previewed);
        if (previewed) onSaved();
        else setPreviewed(true);
      } catch (err) {
        setError(err);
      } finally {
        setBusy(false);
      }
    },
  };
}

/** The end of each form: the preview with its tick, the server's refusal, and the two buttons. */
function Steps({ steps, confirm, summary, disabled, onCancel }: { steps: ReturnType<typeof useTwoSteps>; confirm: string; summary?: ReactNode; disabled?: boolean; onCancel: () => void }) {
  const { previewed, ticked, busy } = steps;
  return (
    <>
      <ErrorNote error={steps.error} />
      {previewed && (
        <section aria-label="Preview" className="flex flex-col gap-2 rounded-md bg-secondary p-4 text-note">
          <p className="font-bold">The server accepts this change. Nothing is saved yet.</p>
          {summary && <p>{summary}</p>}
          <label className="flex cursor-pointer items-center gap-3">
            <input type="checkbox" className="size-5 shrink-0 accent-foreground" checked={ticked} onChange={(e) => steps.setTicked(e.target.checked)} />I have checked this change
          </label>
        </section>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" size="back" className="h-10 px-4" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" size="back" className="h-10 px-4" disabled={busy || disabled || (previewed && !ticked)}>
          {busy ? (previewed ? "Saving…" : "Checking…") : previewed ? confirm : "Preview"}
        </Button>
      </div>
    </>
  );
}

function ReasonBox({ id, value, error, onChange }: { id: string; value: string; error?: string; onChange: (v: string) => void }) {
  return (
    <Labelled id={id} label="Reason (required)" error={error} hint="Kept in the account's history.">
      <textarea id={id} className={cn(inputClass, "h-20 py-2")} aria-invalid={!!error} maxLength={REASON_MAX} value={value} onChange={(e) => onChange(e.target.value)} />
    </Labelled>
  );
}

function ActionPopup({ action, onClose, onDone }: { action: Action; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string>();
  const steps = useTwoSteps((check) => action.run(reason.trim(), check), onDone);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (action.needsReason && !reason.trim()) return setProblem("Give a reason.");
    void steps.submit();
  };
  return (
    <Popup title={action.title} description={action.effect} busy={steps.busy} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={submit}>
        {action.warning && <p className="rounded-md bg-verify p-3 text-note">{action.warning}</p>}
        {action.needsReason && <ReasonBox id="account-reason" value={reason} error={problem} onChange={(v) => (setReason(v), setProblem(undefined), steps.reset())} />}
        <Steps steps={steps} confirm={action.confirm} onCancel={onClose} />
      </form>
    </Popup>
  );
}

/** The role as cards that say what each allows, and the state it covers. */
function RoleChoice({ id, choices, role, state, onChange }: { id: string; choices: ChoiceHelpers; role: StaffRole; state: string; onChange: (role: StaffRole, state: string) => void }) {
  const states = statesFor(role, choices);
  return (
    <>
      <fieldset>
        <legend className="mb-1 text-row-title font-bold">Role</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {choices.roles.map((r) => (
            <label key={r.code} className={cn("flex cursor-pointer items-start gap-3 rounded-md border-2 p-3 text-note hover:bg-background", role === r.code ? "border-foreground bg-secondary" : "border-border")}>
              <input
                type="radio"
                name={`${id}-role`}
                className="mt-0.5 size-4 shrink-0 accent-foreground"
                checked={role === r.code}
                onChange={() => {
                  const allowed = statesFor(r.code, choices);
                  onChange(r.code, allowed.some((s) => s.code === state) ? state : (allowed[0]?.code ?? ""));
                }}
              />
              <span>
                <span className="block font-bold">{r.label}</span>
                <span className="text-row-meta text-muted-foreground">
                  {r.description}
                  {r.requires_mfa && " Needs 2FA."}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Labelled id={`${id}-state`} label="State it covers">
        <Picker id={`${id}-state`} value={state} onChange={(s) => onChange(role, s)} options={states.map((s) => ({ value: s.code, label: s.label }))} />
      </Labelled>
    </>
  );
}

/** The first choice offered: the editor role, in the first state it may cover. */
function useRole(choices: ChoiceHelpers) {
  const [picked, setPicked] = useState<{ role: StaffRole; state: string }>(() => ({ role: "editor", state: statesFor("editor", choices)[0]?.code ?? "" }));
  return { ...picked, set: (role: StaffRole, state: string) => setPicked({ role, state }), body: { role: picked.role, state: picked.state === NATIONAL ? null : picked.state } };
}

function AddRole({ user, choices, run, onClose, onDone }: { user: StaffUser; choices: ChoiceHelpers; run: (body: object, check: boolean) => Promise<unknown>; onClose: () => void; onDone: () => void }) {
  const pick = useRole(choices);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string>();
  const steps = useTwoSteps((check) => run({ ...pick.body, reason: reason.trim() }, check), onDone);
  const held = user.roles.some((g) => g.role === pick.role && (g.state ?? NATIONAL) === pick.state);
  const role = choices.roleLabel(pick.role).toLowerCase();
  return (
    <Popup title="Add a role" description={`What may ${user.display_name} do in the console?`} busy={steps.busy} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason.trim()) return setProblem("Give a reason.");
          void steps.submit();
        }}
      >
        <RoleChoice id="add-role" choices={choices} role={pick.role} state={pick.state} onChange={(r, s) => (pick.set(r, s), steps.reset())} />
        {held && <p className="rounded-md bg-verify p-3 text-note">{`${user.display_name} already has this role for ${choices.stateLabel(pick.state)}.`}</p>}
        <ReasonBox id="add-role-reason" value={reason} error={problem} onChange={(v) => (setReason(v), setProblem(undefined), steps.reset())} />
        <Steps steps={steps} confirm="Add role" disabled={held || !pick.state} onCancel={onClose} summary={`${user.display_name} gets the ${role} role for ${choices.stateLabel(pick.state)}.`} />
      </form>
    </Popup>
  );
}

type HistoryEvent = { at: string; by: string | null; event: string; label: string; details: { reason?: { en?: string }; role?: string; state?: string | null } & Record<string, unknown> };
const EVENTS_SHOWN = 8;

/** GET /users/{id}/history: what happened to the account and which admin did it, newest first. */
function AccountHistory({ id, choices }: { id: string; choices: ChoiceHelpers }) {
  const [limit, setLimit] = useState(EVENTS_SHOWN);
  const history = useQuery({
    queryKey: ["staff", "users", id, "history"],
    queryFn: () => staff<{ total: number; events: HistoryEvent[] }>(`users/${encodeURIComponent(id)}/history?page_size=200`),
  });
  const events = history.data?.events ?? [];
  return (
    <section className="rounded-md border-2 border-border bg-card p-5 text-note">
      <h2 className="text-brand">History</h2>
      {history.isPending && <Loading />}
      <ErrorNote error={history.error} />
      {history.data && events.length === 0 && <p className="mt-3 text-muted-foreground">Nothing has happened to this account yet.</p>}
      {events.length > 0 && (
        <ol className="mt-4 flex flex-col">
          {events.slice(0, limit).map((ev, i, shown) => (
            <li key={`${ev.at}-${i}`} className="relative flex gap-4 pb-4 last:pb-0">
              {i < shown.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-[5px] w-0.5 bg-line" />}
              <span aria-hidden className={cn("relative mt-1.5 size-3 shrink-0 rounded-full border-2 border-foreground", ev.by === null || ev.by === "system" ? "bg-card" : "bg-secondary")} />
              <div className="min-w-0">
                <p>
                  <strong>{ev.label}</strong>
                  {ev.details.role && `: ${choices.roleLabel(ev.details.role)}, ${choices.stateLabel(ev.details.state ?? null)}`}
                </p>
                <p className="text-row-meta text-muted-foreground">
                  {when(ev.at)}
                  {ev.by === "system" ? " · automatic" : ev.by !== null && ` · by ${ev.by}`}
                </p>
                {ev.details.reason?.en && <p className="mt-0.5 break-words">“{ev.details.reason.en}”</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {events.length > limit && (
        <Button variant="outline" size="back" className="mt-4 h-9 px-4" onClick={() => setLimit(limit + 20)}>
          Show older
        </Button>
      )}
      {history.data && limit >= events.length && history.data.total > events.length && (
        <p className="mt-3 text-row-meta text-muted-foreground">
          These are the newest {events.length} of {history.data.total} events.
        </p>
      )}
    </section>
  );
}

/** The password is never shown again, so a click outside or Escape does not close this: only the button does. */
function PasswordPopup({ title, password, name, onDone }: { title: string; password: string; name: string; onDone: () => void }) {
  return (
    <Popup title={title} description={`Give this temporary password to ${name} privately. It is shown only now; they choose their own at the next sign-in.`} busy onClose={onDone}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-secondary p-4">
        <code className="text-brand break-all select-all">{password}</code>
        <Button
          variant="outline"
          size="back"
          className="h-9 gap-2 px-4"
          onClick={() =>
            navigator.clipboard.writeText(password).then(
              () => toast.success("Password copied."),
              () => toast.error("Could not copy. Select the password and copy it."),
            )
          }
        >
          <CopyIcon aria-hidden className="size-4" />
          Copy
        </Button>
      </div>
      <Button size="back" className="h-10 self-end px-4" onClick={onDone}>
        I have saved it
      </Button>
    </Popup>
  );
}

/** POST /users: name, username, email (only its hash is kept), a temporary password and the first role. */
function AddAccount({ choices, onClose }: { choices: ChoiceHelpers; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => ({ username: "", display_name: "", email: "", password: generatePassword() }));
  const [created, setCreated] = useState(false);
  const pick = useRole(choices);
  const username = form.username.trim();
  const name = form.display_name.trim();
  const email = form.email.trim();
  const steps = useTwoSteps(
    (check) => staff("users", { method: "POST", check, body: { username, display_name: name, email, password: form.password, roles: [pick.body] } }),
    () => {
      setCreated(true);
      void queryClient.invalidateQueries({ queryKey: ["staff", "users"] });
    },
  );
  const set = (k: keyof typeof form, v: string) => (setForm({ ...form, [k]: v }), steps.reset());
  if (created) return <PasswordPopup title="Account added" password={form.password} name={name} onDone={onClose} />;

  // The server's own rules (staff accounts API), checked here so a mistake shows before Preview.
  const badUsername = username !== "" && !/^[a-z][a-z0-9._-]{2,31}$/.test(username);
  const badEmail = email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const incomplete = !username || !name || !email || !form.password || !pick.state || badUsername || badEmail;
  return (
    <Popup title="Add account" description="For a new member of the team. Every field is required." busy={steps.busy} onClose={onClose}>
      <form className="flex flex-col gap-4" onSubmit={(e) => (e.preventDefault(), void steps.submit())}>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Labelled id="acc-name" label="Name">
            <input id="acc-name" className={inputClass} autoComplete="off" placeholder="Anjali K." value={form.display_name} onChange={(e) => set("display_name", e.target.value)} />
          </Labelled>
          <Labelled id="acc-username" label="Username" error={badUsername ? "Use 3 to 32 small letters, digits, dots, underscores or hyphens, starting with a letter." : undefined}>
            <input id="acc-username" aria-invalid={badUsername} className={inputClass} autoComplete="off" autoCapitalize="none" placeholder="anjali.k" value={form.username} onChange={(e) => set("username", e.target.value)} />
          </Labelled>
        </div>
        <Labelled id="acc-email" label="Email" hint="Used for sign-in only. It is never shown again." error={badEmail ? "Give an email address such as name@example.org." : undefined}>
          <input id="acc-email" aria-invalid={badEmail} type="email" className={inputClass} autoComplete="off" placeholder="name@example.org" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </Labelled>
        <Labelled id="acc-password" label="Temporary password" hint="You see it once more after saving. They choose their own at the first sign-in.">
          <div className="flex gap-2">
            <input id="acc-password" className={cn(inputClass, "min-w-0 font-mono")} autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} />
            <Button type="button" variant="outline" size="back" className="h-10 shrink-0 gap-2 px-4" onClick={() => set("password", generatePassword())}>
              <RefreshCwIcon aria-hidden className="size-4" />
              New
            </Button>
          </div>
        </Labelled>
        <RoleChoice id="acc" choices={choices} role={pick.role} state={pick.state} onChange={(r, s) => (pick.set(r, s), steps.reset())} />
        <Steps
          steps={steps}
          confirm="Add account"
          disabled={incomplete}
          onCancel={onClose}
          summary={`New account ${username} for ${name}: ${choices.roleLabel(pick.role).toLowerCase()} for ${choices.stateLabel(pick.state)}.`}
        />
      </form>
    </Popup>
  );
}
