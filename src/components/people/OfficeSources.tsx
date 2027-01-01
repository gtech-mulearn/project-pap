import Link from "next/link";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { textLang } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { OfficeSourcesProps } from "./people.types";

/** The official records behind one office, on one small line; each opens its source page. Nothing when there are none. */
export function OfficeSources({ lang, sources, className }: OfficeSourcesProps) {
  if (sources.length === 0) return null;
  return (
    <p className={cn("text-note text-muted-foreground", className)}>
      {t(lang, "records.source")}:{" "}
      {sources.map((source, i) => (
        <span key={source.id} lang={textLang(pick(source.title, lang), lang)}>
          {i > 0 && ", "}
          <Link href={localePath(lang, routes.record(source.id))} className="inline-block py-0.5 underline underline-offset-4">
            {pick(source.title, lang) ?? t(lang, "person.project_untitled")}
          </Link>
        </span>
      ))}
    </p>
  );
}
