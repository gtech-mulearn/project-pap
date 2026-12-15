import { Glyph } from "@/components/art";
import { Card } from "@/components/ui";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { OfficeCardProps } from "./people.types";

/**
 * Figma div.office.pop (13a, 14a, 15, 15a, 15c): the office's title, how it is filled, and what it does. The thullal
 * dancer stands on its top edge. Duties come from the catalog: they are the same for every holder of the office.
 */
export function OfficeCard({ lang, id, title, body, duties = [], glyph, className }: OfficeCardProps) {
  return (
    <Card asChild className={cn("relative bg-glance p-5.5", className)}>
      <section aria-labelledby={id}>
        <Glyph name={glyph} size={78} className="absolute -top-14 right-2 size-19.5" />
        <h2 id={id} className="text-office-title">
          {title}
        </h2>
        {body && <p className="mt-4 text-note text-muted-foreground">{body}</p>}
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
      </section>
    </Card>
  );
}
