import { LiveTag } from "@/components/badges";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { DistrictPicker } from "./DistrictPicker";
import type { DistrictSectionProps } from "./district.types";

/**
 * Figma div.wrap.band: where you are, the district's name, the live tag and the district picker. Only the live pilot
 * has this heading, and the pilot is the Lok Sabha constituency of that name, so "where you are" says so (#39).
 */
export function DistrictHeading({ lang, slug, className }: DistrictSectionProps) {
  return (
    <section aria-labelledby="district-name" className={cn("mx-auto box-content max-w-band px-5 pt-5 desk:px-4 desk:pt-4.5", className)}>
      <Breadcrumb aria-label={t(lang, "district.breadcrumb")}>
        <BreadcrumbList className="font-bold text-emphasis">
          <BreadcrumbItem>{t(lang, "district.kerala")}</BreadcrumbItem>
          <BreadcrumbSeparator>›</BreadcrumbSeparator>
          <BreadcrumbItem>{t(lang, "district.pilotKind")}</BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <h1 id="district-name" className="text-district-title-phone wrap-anywhere desk:-mt-5.5 desk:text-district-title">
        {t(lang, `district.${slug}.name`)}
      </h1>
      <p className="mt-3 text-district-caption text-muted-foreground">
        <LiveTag className="mr-1.5 h-12 align-middle">
          {t(lang, "district.liveNow")}
        </LiveTag>
        {t(lang, `district.${slug}.landmark`)} · <b className="font-bold text-foreground">{t(lang, "district.artHint")}</b>
      </p>
      <DistrictPicker lang={lang} slug={slug} className="mt-3" />
    </section>
  );
}
