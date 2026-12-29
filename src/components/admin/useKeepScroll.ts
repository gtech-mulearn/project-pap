"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/** Where Back or Forward is taking us: `shown` once that page is on screen (its rows may still be loading). */
type Return = { href: string; top: number; shown: boolean };

/**
 * Where a page opens. The console scrolls inside <main>, so the browser does not do this.
 * Another page, kind or record starts at its top; a filter, a sort or a page of the same list stays where it was; Back
 * and Forward return to the place they left, once the rows there are loaded again.
 */
export function useKeepScroll(main: RefObject<HTMLElement | null>) {
  const path = usePathname();
  const search = useSearchParams();
  const address = `${path}?${search}`;
  const place = [path, ...["kind", "id", "user", "ref", "place", "parent"].map((key) => search.get(key) ?? "")].join("|");
  const back = useRef<Return | null>(null);
  const restore = useRef<() => void>(() => {});
  const onScreen = useRef(address);

  useEffect(() => {
    const box = main.current;
    const page = box?.firstElementChild;
    if (!box || !page) return;
    const tops = new Map<string, number>();
    let timer = 0;
    const stop = () => {
      back.current = null;
      window.clearTimeout(timer);
    };
    restore.current = () => {
      const to = back.current;
      if (!to?.shown) return;
      if (to.href !== window.location.href) return stop();
      if (box.scrollHeight - box.clientHeight < to.top) return; // still loading: tried again as the page grows
      box.scrollTop = to.top;
      stop();
    };
    const onPop = () => {
      const { href, pathname, search } = window.location;
      const shown = `${pathname}?${new URLSearchParams(search)}` === onScreen.current;
      window.clearTimeout(timer);
      timer = window.setTimeout(stop, 4000);
      back.current = { href, top: tops.get(href) ?? 0, shown };
      restore.current();
    };
    const onScroll = () => {
      if (!back.current) tops.set(window.location.href, box.scrollTop);
    };
    const grown = new ResizeObserver(() => restore.current());
    grown.observe(page);
    window.addEventListener("popstate", onPop);
    box.addEventListener("scroll", onScroll, { passive: true });
    // Someone who scrolls while it loads stays where they went.
    box.addEventListener("wheel", stop, { passive: true });
    box.addEventListener("touchmove", stop, { passive: true });
    return () => {
      stop();
      grown.disconnect();
      window.removeEventListener("popstate", onPop);
      box.removeEventListener("scroll", onScroll);
      box.removeEventListener("wheel", stop);
      box.removeEventListener("touchmove", stop);
    };
  }, [main]);

  useLayoutEffect(() => {
    // A link to a part of a page (Help) goes to that part.
    if (!window.location.hash && !back.current) main.current?.scrollTo(0, 0);
  }, [place, main]);

  useLayoutEffect(() => {
    onScreen.current = address;
    if (back.current) back.current.shown = true;
    restore.current();
  }, [address]);
}
