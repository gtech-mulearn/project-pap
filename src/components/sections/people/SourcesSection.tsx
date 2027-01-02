import { Glyph } from "@/components/art";
import { OlaCard } from "@/components/cards";
import { Card } from "@/components/ui";
import { pick } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { SOURCE_TYPE_LABEL } from "./source-type";
import type { SourcesSectionProps } from "./people.types";

/**
 * Figma 13e and 14e div#tabp (the same for an MLA and an MP): every official record behind the person's facts, one palm-leaf card each. A card opens the
 * record's source page in `lang`.
 */
export function SourcesSection({ lang, person, sources }: SourcesSectionProps) {
  if (sources.length === 0) {
    return (
      <Card tone="line" className="relative mt-15 px-4 py-3.5">
        <Glyph name="kannadi" size={54} className="absolute -top-11 right-4" />
        <p className="text-note text-muted-foreground">
          {t(lang, "person.sources_not_added", { name: pick(person.name, lang) ?? "" })}
        </p>
      </Card>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-4 desk:mt-6">
      <h2 className="text-section-heading">{t(lang, "person.sources_heading", { count: sources.length })}</h2>
      <ul className="grid grid-cols-1 gap-2 desk:max-w-235 desk:grid-cols-3">
        {sources.map((item) => {
          const label = SOURCE_TYPE_LABEL[item.type];
          return (
            <li key={item.id}>
              <OlaCard
                lang={lang}
                href={localePath(lang, routes.record(item.id))}
                tag={label && t(lang, label)}
                title={pick(item.title, lang) ?? t(lang, "person.project_untitled")}
                issuer={pick(item.issuedBy, lang) ?? undefined}
                reference={item.officialReference ?? undefined}
                action={t(lang, "mla.view")}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
