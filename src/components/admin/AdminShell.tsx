"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { Button } from "./Button";
import { SIGNED_OUT_EVENT, StaffError, staff, type Me } from "@/lib/staff/client";
import { cn } from "@/lib/utils";
import { ConsoleSidebar } from "./ConsoleSidebar";
import { ConsoleTopBar } from "./ConsoleTopBar";
import { useMenuState } from "./menuState";
import { ErrorNote, Loading } from "./parts";
import { PageSkeleton, Skeleton } from "./Skeleton";


/** Seen once per sign-in, so their code loads only then. */
const PendingSteps = dynamic(() => import("./PendingSteps").then((m) => m.PendingSteps), { loading: () => <Loading /> });
const SignIn = dynamic(() => import("./SignIn").then((m) => m.SignIn), { loading: () => <Loading /> });

const MeContext = createContext<Me | null>(null);

/** The signed-in staff member (inside AdminShell only). */
export function useMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe outside AdminShell");
  return me;
}

/**
 * Around every console page (the admin layout), so the menu, the top bar and the session stay in place from page to
 * page. Reads GET /auth/me (§26). Not signed in → sign-in; a first-sign-in step owed → that step (every other staff
 * call answers 403 until then); else the page, with the console menu beside it.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const session = useSyncExternalStore(noChanges, () => minutesLeft(document.cookie, Date.now()) !== null, () => true);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const me = useQuery({
    queryKey: ["staff", "me"],
    queryFn: () => staff<Me>("auth/me"),
    // 401 is the normal signed-out answer: show sign-in at once. Only a network failure is retried (twice).
    retry: (count, error) => error instanceof StaffError && error.code === "network" && count < 2,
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
  if (me.isPending) body = session ? <PageSkeleton /> : <Loading label="Checking your session…" />;
  else if (me.error instanceof StaffError && me.error.status === 401) body = <SignIn onSignedIn={signedIn} />;
  else if (!me.data)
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

  // A check that fails while someone is working (a lost connection) keeps their page: only a 401 ends it.
  const waiting = me.isPending && session;
  const ready = me.data && me.data.pending.length === 0;
  return (
    <div className="flex h-dvh flex-col">
      <header className="shrink-0 border-b border-border bg-card">
        <ConsoleTopBar me={ready ? me.data : null} menuOpen={menuOpen} onMenu={() => setMenuOpen(!menuOpen)} />
        {ready && <SessionEnding />}
      </header>
      <div className="relative flex min-h-0 flex-1">
        {ready && <ConsoleSidebar me={me.data} drawerOpen={menuOpen} onClose={closeMenu} />}
        {waiting && <MenuWaiting />}
        <main ref={main} id="main" className="min-w-0 flex-1 overflow-y-auto px-4 py-5 md:px-6">
          <div className="mx-auto max-w-7xl">{body}</div>
        </main>
      </div>
      <Suspense>
        <StartAtTop main={main} />
      </Suspense>
    </div>
  );
}

const noChanges = () => () => {};

/** The menu's place while the session is checked. */
function MenuWaiting() {
  const { collapsed } = useMenuState();
  return (
    <div aria-hidden className={cn("hidden shrink-0 flex-col gap-4 border-r border-border bg-card py-4 md:flex", collapsed ? "w-14 items-center" : "w-60 px-5")}>
      {["w-24", "w-20", "w-32", "w-32", "w-28", "w-24", "w-20", "w-28"].map((width, i) => (
        <Skeleton key={i} className={cn("h-4", collapsed ? "w-4" : width)} />
      ))}
    </div>
  );
}

/** Another page, kind or record starts at its top; a filter, a sort or a page of the same list stays where it was. */
function StartAtTop({ main }: { main: RefObject<HTMLElement | null> }) {
  const path = usePathname();
  const address = useSearchParams();
  const place = [path, ...["kind", "id", "user", "ref", "place", "parent"].map((key) => address.get(key) ?? "")].join("|");
  useLayoutEffect(() => {
    // A link to a part of a page (Help) goes to that part.
    if (!window.location.hash) main.current?.scrollTo(0, 0);
  }, [place, main]);
  return null;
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
    <p role="status" className="border-t border-border bg-verify px-4 py-2 text-note">
      {left === 0
        ? "Your session has ended. Sign in again: a change saved after it ended did not go through."
        : `Your session ends in ${left} ${left === 1 ? "minute" : "minutes"} (12 hours after sign-in). Save what you are working on, then sign in again.`}
    </p>
  );
}
