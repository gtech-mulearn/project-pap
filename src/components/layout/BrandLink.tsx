import Link from "next/link";
import { BrandIcon } from "@/components/icons";
import { localePath, t } from "@/lib/i18n";
import type { BrandLinkProps } from "./layout.types";

/** Header brand (Figma a.brand): icon and site name, links home. */
export function BrandLink({ lang }: BrandLinkProps) {
  return (
    <Link href={localePath(lang, "/")} className="inline-flex min-w-0 items-center gap-3 rounded-xs text-brand">
      {/* A phone has no room for it beside the menu: the name would take three lines. */}
      <BrandIcon className="size-7.5 shrink-0 max-[26rem]:hidden" />
      {t(lang, "site.name")}
    </Link>
  );
}
