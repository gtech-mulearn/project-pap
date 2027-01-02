"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PageCrumbsProps } from "./navigation.types";

/**
 * Figma button.back + nav.crumb (14): "‹ Back" and where the page sits, Kerala first. Back returns to the previous
 * page, or goes home when the page was opened directly.
 */
export function PageCrumbs({ lang, crumbs, className }: PageCrumbsProps) {
  const router = useRouter();
  const back = () => (window.history.length > 1 ? router.back() : router.push(localePath(lang, "/")));

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <Button variant="outline" size="back" onClick={back}>
        {t(lang, "place.back")}
      </Button>
      <nav aria-label={t(lang, "person.crumbs_label")}>
        <ol className="flex flex-wrap items-center gap-x-1 text-row-meta font-bold text-muted-foreground">
          {crumbs.map((crumb, i) => (
            <li key={crumb.label} className="flex items-center gap-x-1">
              {i > 0 && <span aria-hidden="true">›</span>}
              {crumb.href ? (
                <Link href={crumb.href} className="py-1 hover:text-foreground">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-foreground">
                  {crumb.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
