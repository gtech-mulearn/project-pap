import Link from "next/link";
import { Landmark } from "@/components/art";
import { LiveTag } from "@/components/badges";
import { Button, Card } from "@/components/ui";
import { localePath, otherLang, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { DistrictCardProps } from "./home.types";

/** Figma V6/District card (map) (583:16852): opens next to the map when a district is tapped. */
export function DistrictCard({ lang, slug, live, onLookInside, className }: DistrictCardProps) {
  const name = t(lang, `district.${slug}.name`);

  return (
    <Card tone="raised" className={cn("relative w-75 overflow-hidden pb-4", className)}>
      <div className="mt-1.5 ml-3 border-b-2 border-border">
        <Landmark slug={slug} className="h-37.5 object-cover object-bottom" />
      </div>
      {live && <LiveTag className="absolute top-1.5 left-3 -rotate-2">{t(lang, "district.live")}</LiveTag>}
      <div className="flex flex-col px-4.5 pt-3">
        <h2 className="text-district-name">{name}</h2>
        <p lang={otherLang(lang)} className="text-ml-name text-emphasis">
          {t(otherLang(lang), `district.${slug}.name`)}
        </p>
        <p className="mt-2 text-button">
          {live ? t(lang, "district.ernakulam.summary") : t(lang, "district.later", { name })}
        </p>
        <p className="mt-1 text-row-meta text-muted-foreground">{t(lang, `district.${slug}.landmark`)}</p>
        {onLookInside && (
          <Button variant="outline" size="wide" className="mt-4" onClick={onLookInside}>
            {t(lang, "map.lookInside")}
          </Button>
        )}
        <Button asChild size="wide" className={onLookInside ? "mt-2" : "mt-4"}>
          <Link href={localePath(lang, `/district/${slug}`)}>
            {live ? t(lang, "district.explore", { name }) : t(lang, "district.open")}
          </Link>
        </Button>
      </div>
    </Card>
  );
}
