"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { BrandIcon } from "@/components/icons";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";
import { SIGNED_OUT_EVENT, StaffError, canAdmin, canVerify, roleLabels, staff, type Me } from "@/lib/staff/client";
import { categorise, inMenu, kindHref } from "./catalogue";
import { HELP_FOR } from "./ConsoleHelp";
import { GlobalSearch } from "./GlobalSearch";
import { ErrorNote, Loading, useKinds } from "./parts";
import { PendingSteps } from "./PendingSteps";
import { RecentRecords, forgetRecent } from "./RecentRecords";
import { SignIn } from "./SignIn";

const MeContext = createContext<Me | null>(null);

/** The signed-in staff member (inside AdminShell only). */
export function useMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe outside AdminShell");
  return me;
}

/**
 * Every console page: reads GET /auth/me (§26). Not signed in → sign-in; a first-sign-in step owed → that step
 * (every other staff call answers 403 until then); else the page, with the console menu beside it. `kind` marks the
 * kind being worked on in the menu.
 */
export function AdminShell({ children, kind }: { children: ReactNode; kind?: string }) {
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const me = useQuery({
    queryKey: ["staff", "me"],
    queryFn: () => staff<Me>("auth/me"),
    // 401 is the normal signed-out answer: show sign-in at once. Only a network failure is retried (twice).
    retry: (count, error) => error instanceof StaffError && error.code === "network" && count < 2,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });

  // A call that finds the session over while signed in: forget everything and ask who is signed in (→ sign-in).
  useEffect(() => {
    const reset = () => {
      if (queryClient.getQueryData(["staff", "me"])) void queryClient.resetQueries({ queryKey: ["staff"] });
    };
    window.addEventListener(SIGNED_OUT_EVENT, reset);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, reset);
  }, [queryClient]);

  const signedIn = () => void queryClient.resetQueries({ queryKey: ["staff"] });

  let body: ReactNode;
  if (me.isPending) body = <Loading label="Checking your session…" />;
  else if (me.error instanceof StaffError && me.error.status === 401) body = <SignIn onSignedIn={signedIn} />;
  else if (me.error)
    // Network failure or server error: not "signed out", so say so and offer a retry.
    body = (
      <div className="flex flex-col gap-3">
        <ErrorNote error={me.error} />
        <Button variant="outline" className="self-start" onClick={() => void me.refetch()}>
          Try again
        </Button>
      </div>
    );
  else if (me.data.pending.length > 0) body = <PendingSteps me={me.data} onDone={signedIn} />;
  else body = <MeContext.Provider value={me.data}>{children}</MeContext.Provider>;

  const pathname = usePathname();
  const ready = me.data && me.data.pending.length === 0;
  return (
    <div className="flex h-dvh flex-col">
      <header className="shrink-0 border-b-2 border-border bg-background">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            {ready && (
              <Button variant="outline" size="back" className="md:hidden" aria-expanded={menuOpen} aria-controls="console-nav" onClick={() => setMenuOpen(!menuOpen)}>
                {menuOpen ? "Close menu" : "Menu"}
              </Button>
            )}
            <Link href="/admin" className="inline-flex items-center gap-2 text-panel-title font-bold">
              <BrandIcon className="size-7" />
              PAP staff console
            </Link>
          </div>
          {ready && <GlobalSearch />}
          {ready && <RecentRecords />}
          {ready && (
            <Link href={`/admin/help#${HELP_FOR[pathname] ?? "dashboard"}`} className="text-note underline">
              Help
            </Link>
          )}
          {ready && <SessionBar me={me.data} />}
        </div>
        {ready && <SessionEnding />}
      </header>
      <div className="relative flex min-h-0 flex-1">
        {ready && (
          <aside
            id="console-nav"
            className={cn(
              "shrink-0 overflow-y-auto border-border bg-card md:static md:block md:w-64 md:border-r-2",
              menuOpen ? "absolute inset-0 z-10 block" : "hidden",
            )}
          >
            <ConsoleNav me={me.data} kind={kind} onNavigate={() => setMenuOpen(false)} />
          </aside>
        )}
        <main id="main" className="min-w-0 flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <div className="mx-auto max-w-5xl">{body}</div>
        </main>
      </div>
    </div>
  );
}

/** Minutes left in the session, from the cookie the proxy sets at sign-in (null when there is none). */
export function minutesLeft(cookie: string, now: number): number | null {
  const raw = cookie.split("; ").find((c) => c.startsWith("pap_staff_session_end="));
  const end = raw ? Date.parse(decodeURIComponent(raw.slice("pap_staff_session_end=".length))) : NaN;
  return Number.isNaN(end) ? null : Math.max(0, Math.ceil((end - now) / 60_000));
}

/**
 * D35: the session lasts 12 hours from sign-in and refreshing never extends it (API reference §26), so there is no
 * "stay signed in": 10 minutes before the end, say when it ends so the work in hand can be saved first.
 */
function SessionEnding() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(minutesLeft(document.cookie, Date.now()));
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  if (left === null || left > 10) return null;
  return (
    <p role="status" className="border-t-2 border-border bg-accent px-4 py-2 text-note">
      {left === 0
        ? "Your session has ended. Sign in again: a change saved after it ended did not go through."
        : `Your session ends in ${left} ${left === 1 ? "minute" : "minutes"} (12 hours after sign-in). Save what you are working on, then sign in again.`}
    </p>
  );
}

function SessionBar({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    setBusy(true);
    // The proxy clears the cookies whatever the API answers.
    await staff("auth/logout", { method: "POST" }).catch(() => null);
    forgetRecent();
    queryClient.clear();
    await queryClient.resetQueries({ queryKey: ["staff"] });
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-3 text-note">
      <span className="hidden text-right leading-tight sm:block">
        <span className="block font-bold">{me.display_name}</span>
        <span className="block text-row-meta text-muted-foreground">{roleLabels(me).join(", ") || "no role"}</span>
      </span>
      <Button variant="outline" size="back" onClick={signOut} disabled={busy}>
        {busy ? "Signing out…" : "Sign out"}
      </Button>
    </div>
  );
}

/**
 * Dashboard and work queues by role, then the kinds that have their own page, by group (GET /kinds; admin notes summary).
 * Kinds added inside another record are left out (catalogue.ts). The data sheet upload is retired (N44, Q10): data
 * comes in through each section's Import CSV.
 */
function ConsoleNav({ me, kind, onNavigate }: { me: Me; kind?: string; onNavigate: () => void }) {
  const pathname = usePathname();
  const kinds = useKinds();
  const item = (href: string, label: string, current: boolean) => (
    <Link
      key={href}
      href={href}
      onClick={onNavigate}
      aria-current={current ? "page" : undefined}
      className={cn("block rounded-md px-3 py-1.5 text-note hover:bg-accent", current && "bg-secondary font-bold")}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Console" className="flex flex-col gap-4 p-3">
      <div className="flex flex-col gap-0.5">
        {item("/admin", "Dashboard", pathname === "/admin" && !kind)}
        {canVerify(me) && item("/admin/queue", "To verify", pathname === "/admin/queue")}
        {item("/admin/reports", "Reader feedback", pathname === "/admin/reports")}
        {item("/admin/coverage", "Coverage register", pathname === "/admin/coverage")}
        {canAdmin(me) && item("/admin/accounts", "Staff accounts", pathname === "/admin/accounts")}
      </div>
      {kinds.isPending && <Loading label="Loading record kinds…" />}
      {kinds.error && <ErrorNote error={kinds.error} />}
      {kinds.data &&
        categorise(kinds.data).map((c) => (
          <div key={c.id} className="flex flex-col gap-0.5">
            <p className="px-3 text-row-meta font-bold tracking-wide text-muted-foreground uppercase">{c.title}</p>
            {c.kinds
              .filter((k) => inMenu(k.kind))
              .map((k) => item(kindHref(k.kind), k.label, k.kind === "person" ? pathname.startsWith("/admin/people") : k.kind === kind && pathname !== "/admin/queue"))}
          </div>
        ))}
    </nav>
  );
}
