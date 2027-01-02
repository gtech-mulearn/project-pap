"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// A failed download leaves the line empty: it must not replace the page with the error view.
const ReaderLinksContent = dynamic(
  () =>
    import("./ReaderLinksContent").then(
      (m) => m.ReaderLinksContent,
      () => () => null,
    ),
  { ssr: false },
);

export type ReaderLinksProps = { lang: Lang; recordId?: string; className?: string };

/**
 * The page footnote's "Report an error" (with the page path and, when known, the record) and, once verified, "My
 * messages". It is at the end of every page, so it loads when the reader comes near it (#239); its line is kept free.
 */
export function ReaderLinks({ className, ...props }: ReaderLinksProps) {
  const place = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [empty, setEmpty] = useState(false);
  const onEmpty = useCallback(() => setEmpty(true), []);

  useEffect(() => {
    // Not on a saved page read offline: nothing can be sent from there.
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && navigator.onLine && setNear(true), { rootMargin: "200px" });
    observer.observe(place.current!);
    return () => observer.disconnect();
  }, []);

  if (empty) return null;
  return (
    <div ref={place} className={cn("min-h-7.5 text-note", className)}>
      {near && <ReaderLinksContent {...props} onEmpty={onEmpty} />}
    </div>
  );
}
