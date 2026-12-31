import Link from "next/link";
import { BrandIcon } from "@/components/icons";
import { localePath, t } from "@/lib/i18n";
import type { BrandLinkProps } from "./layout.types";

/** Header brand (Figma a.brand): icon and site name, links home. */
export function BrandLink({ lang }: BrandLinkProps) {
  return (
    <Link href={localePath(lang, "/")} className="inline-flex min-w-0 items-center gap-3 rounded-xs text-brand max-[28rem]:text-badge">
      {/* A phone has no room for it beside the menu, nor for the full text size: "പൊതുരേഖകൾ" cannot wrap and ran under the button. */}
      <BrandIcon className="size-7.5 shrink-0 max-[28rem]:hidden" />
      {t(lang, "site.name")}
    </Link>
  );
}
