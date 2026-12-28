import Link from "next/link";
import { Glyph } from "@/components/art";
import { Card } from "@/components/ui";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { officeDates } from "@/lib/person/office";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { OfficeCardProps } from "./people.types";

/**
 * Figma div.office.pop (13a, 14a, 15, 15a, 15c): the office's title, how it is filled, and what it does. The thullal
 * dancer stands on its top edge. Duties come from the catalog: they are the same for every holder of the office.
 */
export function OfficeCard({ lang, id, title, body, duties = [], office, glyph, className }: OfficeCardProps) {
  const dates = office && officeDates(lang, office);
  return (
    <Card asChild className={cn("relative bg-glance p-5.5", className)}>
      <section aria-labelledby={id}>
        {glyph && <Glyph name={glyph} size={78} className="absolute -top-14 right-2 size-19.5" />}
        <h2 id={id} className="text-office-title">
          {title}
        </h2>
        {body && (
          <p className="mt-4 text-note text-muted-foreground">
            {body}
            {office?.awaiting?.portfolio && <VerifyMark lang={lang} />}
          </p>
        )}
        {dates && (
          <p className="mt-1.5 flex items-center gap-1.5 text-note font-bold">
            {dates}
            {office.awaiting?.start && <VerifyMark lang={lang} />}
          </p>
        )}
        {duties.length > 0 && (
          <>
            <h3 className="mt-4 text-caps-label">{t(lang, "mla.what_this_office_does")}</h3>
            <ul className="mt-1.5 list-disc pl-5 text-body">
              {duties.map((duty) => (
                <li key={duty}>{duty}</li>
              ))}
            </ul>
          </>
        )}
        {office && office.sources.length > 0 && (
          <p className="mt-4 text-note text-muted-foreground">
            {t(lang, "records.source")}:{" "}
            {office.sources.map((source, i) => (
              <span key={source.id}>
                {i > 0 && ", "}
                <Link href={localePath(lang, routes.record(source.id))} className="underline underline-offset-4">
                  {pick(source.title, lang) ?? source.id}
                </Link>
              </span>
            ))}
          </p>
        )}
      </section>
    </Card>
  );
}
