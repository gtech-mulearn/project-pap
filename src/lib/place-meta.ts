import type { Metadata } from "next";
import { liveCopy } from "@/data/live-copy";
import { officeRole } from "@/lib/api/adapters/common";
import { localize, localizeFact } from "@/lib/api/format";
import type { PlaceDetail } from "@/lib/api/types";
import { t, type Lang, type Localized } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

/** The name with the kind of seat: Ernakulam is both an assembly and a Lok Sabha constituency. A local body's name says its kind. */
export function placeFullName({ name, type }: Pick<PlaceDetail, "name" | "type">): Localized {
  const own = localizeFact(name);
  if (type === "assembly_constituency") return liveCopy.assemblyName(own);
  return type === "lok_sabha_constituency" ? liveCopy.lokSabhaName(own) : own;
}

/** Title, description and share card of a place page: who holds its own office now, when known, then what the page shows. */
export function placePageMeta(lang: Lang, slug: string, place: PlaceDetail): Metadata {
  const title = placeFullName(place)[lang];
  const holder = place.representatives.find((r) => r.for_place.id === place.id && r.is_current !== false);
  return pageMeta({
    lang,
    path: routes.place(slug),
    title,
    description: describe(
      title,
      holder && `${officeRole(holder)[lang]}: ${localize(holder.person.name)[lang]}`,
      t(lang, place.type === "local_body" ? "meta.localBody" : "meta.seat"),
    ),
  });
}
