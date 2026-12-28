import { Suspense } from "react";
import { KasavuBorder } from "@/components/art";
import { LanguageToggle } from "@/components/navigation";
import { BrandLink } from "./BrandLink";
import { NavRunner } from "./NavRunner";
import type { SiteHeaderProps } from "./layout.types";

/** Figma V6/Header (desktop) (600:21583): brand, language toggle, kasavu border. Sticks on scroll. */
export function SiteHeader({ lang }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-background">
      <div className="mx-auto box-content flex max-w-band flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
        <BrandLink lang={lang} />
        <LanguageToggle lang={lang} className="ml-auto shrink-0" />
      </div>
      <KasavuBorder />
      {/* useSearchParams needs a Suspense boundary on statically rendered pages. */}
      <Suspense fallback={null}>
        <NavRunner />
      </Suspense>
    </header>
  );
}
