import type { CSSProperties } from "react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui";
import { RipeningCard, SceneHero } from "@/components/sections/places";
import { localePath, otherLang, t } from "@/lib/i18n";
import { DistrictPicker } from "./DistrictPicker";
import type { DistrictSectionProps } from "./district.types";

/**
 * Desktop and Phone · 04c · District not live yet (Figma 595:51598, 595:51868): the district's picture (Kozhikode
 * has its halwa stall; the others have none drawn yet), its name, the district picker and a "Still ripening" card.
 */
export function DistrictLater({ lang, slug }: DistrictSectionProps) {
  const name = t(lang, `district.${slug}.name`);
  const art = slug === "kozhikode";

  return (
    <>
      {art && <SceneHero art="halwa" label={t(lang, "district.kozhikode.artLabel")} />}
      <section aria-labelledby="district-name" className="@container mx-auto box-content max-w-band px-5 pt-5 desk:px-4 desk:pt-6.5">
        <Breadcrumb aria-label={t(lang, "district.breadcrumb")}>
          <BreadcrumbList className="font-bold text-emphasis">
            <BreadcrumbItem>{t(lang, "district.kerala")}</BreadcrumbItem>
            <BreadcrumbSeparator>›</BreadcrumbSeparator>
            <BreadcrumbItem>{t(lang, "district.kind")}</BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {/* Desktop: a name too long for one line at 128px gets smaller. The factor is the longest name's em width per letter. */}
        <h1
          id="district-name"
          className="text-district-title-phone wrap-anywhere desk:-mt-3 desk:text-district-title"
          style={{ "--text-district-title": `min(128px, 100cqw / ${name.length * (lang === "ml" ? 0.64 : 0.525)})` } as CSSProperties}
        >
          {name}
        </h1>
        <p lang={otherLang(lang)} className="text-place-ml-phone text-emphasis desk:-mt-2 desk:text-place-ml">
          {t(otherLang(lang), `district.${slug}.name`)}
        </p>
        <p className="mt-2 text-district-caption text-muted-foreground">
          {t(lang, `district.${slug}.landmark`)}
          {art && (
            <>
              {" · "}
              <b className="font-bold text-foreground">{t(lang, "district.kozhikode.artHint")}</b>
            </>
          )}
        </p>
        <DistrictPicker lang={lang} slug={slug} className="mt-4" />
      </section>
      <div className="mx-auto box-content max-w-page px-5 pt-10 desk:px-4 desk:pt-16">
        <RipeningCard
          lang={lang}
          title={t(lang, "district.ripening.title", { name })}
          body={t(lang, "district.ripening.body", { name })}
          link={{ label: t(lang, "placePage.seeDistrict", { name: t(lang, "district.ernakulam.name") }), href: localePath(lang, "/district/ernakulam") }}
        />
      </div>
    </>
  );
}
