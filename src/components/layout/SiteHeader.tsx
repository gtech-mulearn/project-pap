import { Suspense } from "react";
import { KasavuBorder } from "@/components/art";
import { LanguageToggle } from "@/components/navigation";
import { BrandLink } from "./BrandLink";
import { NavRunner } from "./NavRunner";
import { SiteMenu } from "./SiteMenu";
import type { SiteHeaderProps } from "./layout.types";

/** Figma V6/Header (desktop) (600:21583): brand, menu and search (#229), language toggle, kasavu border. Sticks on scroll. */
export function SiteHeader({ lang }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-background">
      {/* One row from 360px (Figma phone): a wrap that depends on the font made the page jump when it loaded (#126). */}
      <div className="mx-auto box-content flex max-w-band flex-wrap items-center min-[22.5rem]:flex-nowrap justify-between gap-x-3 gap-y-2 px-4 py-2.5">
        <BrandLink lang={lang} />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <SiteMenu lang={lang} />
          <LanguageToggle lang={lang} className="shrink-0" />
        </div>
      </div>
      <KasavuBorder />
      {/* useSearchParams needs a Suspense boundary on statically rendered pages. */}
      <Suspense fallback={null}>
        <NavRunner />
      </Suspense>
    </header>
  );
}
