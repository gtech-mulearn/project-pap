"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Button } from "@/components/ui";
import { LANG_COOKIE, LANGS, basePath, localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { LanguageToggleProps } from "./navigation.types";

function Toggle({ lang, className, query }: LanguageToggleProps & { query: string }) {
  const path = basePath(usePathname());
  // The old addresses redirect to the language of the page read last (src/middleware.ts).
  useEffect(() => {
    document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  }, [lang]);

  return (
    <nav
      aria-label={t(lang, "lang.label")}
      className={cn("flex h-11 overflow-hidden rounded-full border-2 border-border bg-card", className)}
    >
      {LANGS.map((option) => (
        <Button
          key={option}
          asChild
          variant="segment"
          size="segment"
          data-active={option === lang ? "" : undefined}
        >
          <Link
            href={`${localePath(option, path)}${query ? `?${query}` : ""}`}
            // No prefetch (#55): on a 404 page Next never reads the 404 prefetch's body, so the request stays open.
            prefetch={false}
            hrefLang={option}
            lang={option}
            aria-current={option === lang ? "page" : undefined}
          >
            {t(option, `lang.${option}`)}
          </Link>
        </Button>
      ))}
    </nav>
  );
}

function ToggleWithQuery(props: LanguageToggleProps) {
  return <Toggle {...props} query={useSearchParams().toString()} />;
}

/**
 * Figma V6/Language toggle (564:8339). Custom composition of shadcn Button links:
 * each language is its own URL, so these are links, not a toggle group. The other language keeps the page's query
 * (?q= on 03, ?election= on place pages); useSearchParams needs a Suspense boundary on statically rendered pages.
 */
export function LanguageToggle(props: LanguageToggleProps) {
  return (
    <Suspense fallback={<Toggle {...props} query="" />}>
      <ToggleWithQuery {...props} />
    </Suspense>
  );
}
