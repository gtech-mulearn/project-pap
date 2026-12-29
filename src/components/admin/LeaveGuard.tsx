"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "./Button";
import { Popup } from "./parts";

type Ask = (go: () => void) => void;
/** The forms with unsaved changes on this page, the newest last (a pop-up's form over the page's own): the newest asks before the page is left. */
const asking: Ask[] = [];

/** Leave the page by a button or a search result: at once, or after the question when a form has unsaved changes. */
export const leaving = (go: () => void) => {
  const ask = asking.at(-1);
  return ask ? ask(go) : go();
};

/** The console address a click would open in this tab; null for a new tab, a download, another site or a jump on this page. */
export function leavesTo(e: Pick<MouseEvent, "target" | "button" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">, here: Location): string | null {
  const a = e.target instanceof Element ? e.target.closest("a") : null;
  if (!a?.href || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return null;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return null;
  const to = new URL(a.href, here.href);
  if (to.origin !== here.origin || (to.hash && to.pathname + to.search === here.pathname + here.search)) return null;
  return to.pathname + to.search + to.hash;
}

/** Leaving a form with unsaved changes asks first (N16): closing the tab, and any link or search result in the console. */
export function LeaveGuard({ dirty }: { dirty: boolean }) {
  const router = useRouter();
  const [go, setGo] = useState<(() => void) | null>(null);
  useEffect(() => {
    if (!dirty) return;
    const ask: Ask = (next) => setGo(() => next);
    const unload = (e: BeforeUnloadEvent) => e.preventDefault();
    // Before the link's own handler, which would already open the page.
    const click = (e: MouseEvent) => {
      const to = leavesTo(e, window.location);
      if (!to || asking.at(-1) !== ask) return; // one question, however many forms are unsaved
      e.preventDefault();
      e.stopPropagation();
      ask(() => router.push(to));
    };
    asking.push(ask);
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      asking.splice(asking.indexOf(ask), 1);
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, router]);

  if (!go || !dirty) return null;
  return (
    <Popup title="Leave without saving?" description="Your changes are not saved. A draft stays in this browser and is offered when you open this form again." busy={false} onClose={() => setGo(null)}>
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => (setGo(null), go())}>
          Leave
        </Button>
        <Button type="button" onClick={() => setGo(null)}>
          Keep editing
        </Button>
      </div>
    </Popup>
  );
}
