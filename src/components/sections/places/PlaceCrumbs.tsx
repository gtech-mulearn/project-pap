import Link from "next/link";
import { Fragment } from "react";
import { localePath, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { BackPill } from "./BackPill";
import type { PlaceCrumbsProps } from "./places.types";

/** Figma div.crumbs: "‹ Back", then Kerala › … › this page. The last crumb is the current page. */
export function PlaceCrumbs({ lang, trail, className }: PlaceCrumbsProps) {
  const parent = [...trail].reverse().find((crumb) => crumb.href)?.href ?? localePath(lang, "/");

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BackPill label={t(lang, "placePage.back")} fallback={parent} />
      <nav aria-label={t(lang, "district.breadcrumb")} className="min-w-0">
        <ol className="flex flex-wrap items-center gap-x-1 text-chip text-muted-foreground">
          {trail.map((crumb, i) => (
            <Fragment key={i}>
              {i > 0 && <li aria-hidden="true">›</li>}
              <li>
                {i === trail.length - 1 ? (
                  <span aria-current="page" className="text-foreground">
                    {crumb.label}
                  </span>
                ) : crumb.href ? (
                  <Link href={crumb.href} className="inline-block py-1 hover:text-foreground hover:underline">
                    {crumb.label}
                  </Link>
                ) : (
                  crumb.label
                )}
              </li>
            </Fragment>
          ))}
        </ol>
      </nav>
    </div>
  );
}
