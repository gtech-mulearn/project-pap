import Link from "next/link";
import { Fragment, useId } from "react";
import { v6Href } from "@/lib/district";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { Glyph } from "@/components/art/Glyph";
import type { ChainRung, InChargeProps } from "./places.types";

/** The name for a rung's avatar: a person's, "" when the office has nobody on record, undefined for a count ("42 wards"). */
function personName(rung: ChainRung) {
  if (/^\d+$/.test(rung.avatar)) return undefined;
  return rung.photo === undefined ? "" : rung.name.en; // the API adapters give every person a photo, or null
}

/**
 * Figma "In charge here": the chain of offices from Parliament down to this place, joined by gold rungs.
 * One row on desktop; on a phone it swipes sideways. Rungs with a page link to it, the "You are here" one too.
 */
export function InCharge({ lang, rungs, className }: InChargeProps) {
  const id = useId();
  if (rungs.length === 0) return null;

  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground uppercase">
        <Glyph name="kathakali" size={30} />
        {t(lang, "placePage.inChargeHere")}
      </h2>
      <ol className="-mx-5 mt-1 flex items-center overflow-x-auto px-5 pt-1 pb-2 desk:mx-0 desk:flex-wrap desk:gap-y-3 desk:overflow-visible desk:px-0">
        {rungs.map((rung, i) => {
          const body = (
            <>
              <Avatar text={rung.avatar} name={personName(rung)} photo={rung.photo} />
              <span className="min-w-0">
                <span className="block text-caption font-bold whitespace-nowrap text-emphasis uppercase">{rung.label[lang]}</span>
                <span className="block text-compact leading-tight font-bold whitespace-nowrap">{rung.name[lang]}</span>
              </span>
            </>
          );
          const rungClass =
            "flex h-16 shrink-0 items-center gap-2.5 rounded-row border-2 border-border bg-card pr-7 pl-2.5";
          // A section of another page needs a full load: Next looks for it while the loading screen shows, and never scrolls (#179).
          const RungLink = rung.href && /^\/.*#/.test(rung.href) ? "a" : Link;
          return (
            <Fragment key={i}>
              {i > 0 && (
                <li aria-hidden="true" className="h-1 w-6.5 shrink-0 rounded-full bg-linear-to-r from-icon-accent to-kasavu-edge" />
              )}
              <li className="shrink-0">
                {rung.href ? (
                  <RungLink
                    href={v6Href(lang, rung.href)}
                    aria-current={rung.current ? "page" : undefined}
                    className={cn(rungClass, "hover:bg-accent")}
                  >
                    {body}
                  </RungLink>
                ) : (
                  <span aria-current={rung.current ? "page" : undefined} className={rungClass}>
                    {body}
                  </span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </section>
  );
}
