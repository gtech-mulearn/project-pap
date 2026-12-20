import { Glyph } from "@/components/art";
import { OfficeRow } from "@/components/rows";
import { Card } from "@/components/ui";
import { TileIcon } from "@/components/ui/TileIcon";
import { localePath, t } from "@/lib/i18n";
import { isLocalOffice } from "@/lib/person/office";
import { routes } from "@/lib/routes";
import type { ProfileSectionProps } from "./people.types";

/**
 * Figma 13 div#tabp "Profile" (595:69760): the declaration summary from the ECI Form 26 affidavit; for a local body
 * office (15 to 15c), from the declaration filed with the State Election Commission.
 * With no affidavit it says so instead of drawing empty cards; with one, a row opens the full declaration (page 16).
 * shortcut: the education, assets, cases, age and occupation cards come with the affidavit data (page 16).
 */
export function ProfileSection({ lang, person }: ProfileSectionProps) {
  return (
    <section aria-labelledby="profile" className="mt-10 flex flex-col gap-3 desk:mt-12">
      <h2 id="profile" className="relative w-fit text-section-heading">
        {t(lang, "mla.profile")}
        <Glyph
          name="kathakali"
          size={92}
          className="absolute -top-4 left-full ml-5 size-19.5 max-w-none desk:-top-5.75 desk:size-23"
        />
      </h2>
      {person.declarationAdded ? (
        <OfficeRow
          media={<TileIcon icon="doc" size={40} className="bg-secondary" />}
          title={t(lang, "person.declaration_link")}
          href={localePath(lang, routes.personDeclaration(person.id))}
        />
      ) : (
        // The card covers the glyph's lower half, like Figma's declaration cards do.
        <Card tone="line" className="relative px-4 py-3.5">
          <p className="text-note text-muted-foreground">
            {t(lang, isLocalOffice(person.level) ? "person.sec_declaration_not_added" : "person.declaration_not_added")}
          </p>
        </Card>
      )}
    </section>
  );
}
