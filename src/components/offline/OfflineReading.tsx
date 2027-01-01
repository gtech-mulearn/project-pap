"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { formatDate } from "@/lib/dates";
import { t, type Lang } from "@/lib/i18n";

/** Put in the page by public/sw.js when it shows a saved copy: when the copy was saved. */
const savedMeta = () => document.querySelector<HTMLMetaElement>('meta[name="pap-saved-at"]');
const noChanges = () => () => {};

/** The site's files the browser loaded, for public/sw.js to save: the fonts and resized pictures are not named in the HTML. */
const pageFiles = () => [
  ...new Set(
    performance
      .getEntriesByType("resource")
      .map((entry) => new URL(entry.name))
      .filter((url) => url.origin === location.origin && /^\/(_next\/(static|image)|art|assets)(\/|$)/.test(url.pathname))
      .map((url) => url.href),
  ),
];

/**
 * Offline reading (#111): asks the service worker (public/sw.js) to save each page the reader opens, and says so when
 * the page on screen is a saved copy. Needs a Suspense boundary (useSearchParams on statically rendered pages).
 */
export function OfflineReading({ lang }: { lang: Lang }) {
  const page = `${usePathname()}?${useSearchParams()}`;
  const [firstPage] = useState(page);
  const savedAt = useSyncExternalStore(noChanges, () => savedMeta()?.content ?? null, () => null);

  useEffect(() => {
    // The saved copy is the page the browser loaded; the ones opened from it by link come from the server.
    if (page !== firstPage) savedMeta()?.remove();
  }, [page, firstPage]);

  useEffect(() => {
    // Not in `npm run dev`: its files change under the same names.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const { serviceWorker } = navigator;
    const stop = new AbortController();
    const url = location.href;
    const send = () => serviceWorker.controller?.postMessage({ type: "keep", url, files: pageFiles() });
    const keep = () => {
      send();
      // Again for a font that was still on its way: the worker did not see it, and it was not in the list yet.
      document.fonts.ready.then(send);
    };
    const start = () => {
      serviceWorker.register("/sw.js").catch(() => {}); // blocked by the browser's settings: the site works without it
      // On the first visit the worker takes over a little later; the files it did not see are sent then.
      if (serviceWorker.controller) keep();
      else serviceWorker.addEventListener("controllerchange", keep, { once: true, signal: stop.signal });
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true, signal: stop.signal });
    return () => stop.abort();
  }, [page]);

  if (!savedAt || page !== firstPage) return null;
  return (
    <p role="status" className="border-b-2 border-border bg-secondary px-4 py-2 text-center text-note font-bold">
      {/* The reader's own calendar day (formatDate reads UTC). */}
      {t(lang, "offline.savedCopy", { date: formatDate(new Date(savedAt).toLocaleDateString("en-CA"), lang) })}
    </p>
  );
}
