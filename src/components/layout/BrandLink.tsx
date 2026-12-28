import Link from "next/link";
import { BrandIcon } from "@/components/icons";
import { localePath, t } from "@/lib/i18n";
import type { BrandLinkProps } from "./layout.types";

/** Header brand (Figma a.brand): icon and site name, links home. */
export function BrandLink({ lang }: BrandLinkProps) {
  return (
    <Link href={localePath(lang, "/")} className="inline-flex min-w-0 items-center gap-3 rounded-xs text-brand">
      <BrandIcon className="size-7.5" />
      {t(lang, "site.name")}
    </Link>
  );
}
