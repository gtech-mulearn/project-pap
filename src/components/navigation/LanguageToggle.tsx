"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui";
import { LANGS, basePath, localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { LanguageToggleProps } from "./navigation.types";

/**
 * Figma V6/Language toggle (564:8339). Custom composition of shadcn Button links:
 * each language is its own URL, so these are links, not a toggle group.
 */
export function LanguageToggle({ lang, className }: LanguageToggleProps) {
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
            href={localePath(option, path)}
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
