"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui";
import { LANGS, basePath, localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { LanguageToggleProps } from "./navigation.types";

function Toggle({ lang, className, query }: LanguageToggleProps & { query: string }) {
  const path = basePath(usePathname());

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
