import { Glyph } from "@/components/art";
import { DeclarationDetails } from "@/components/sections/records/DeclarationDetails";
import { Card } from "@/components/ui";
import { pick } from "@/lib/api/format";
import { t } from "@/lib/i18n";
import { isLocalOffice } from "@/lib/person/office";
import type { ProfileSectionProps } from "./people.types";

/**
 * Figma 13 div#tabp "Profile" (595:69760): the declaration from the ECI Form 26 affidavit; for a local body
 * office (15 to 15c), from the declaration filed with the State Election Commission.
 * With no affidavit or when it did not load, it says so instead of drawing empty cards; with one, everything declared is shown here.
 */
export function ProfileSection({ lang, person, declaration }: ProfileSectionProps) {
  const name = pick(person.name, lang) ?? "";
  return (
    <section aria-labelledby="profile" className="mt-10 flex flex-col gap-3 desk:mt-12">
      {/* The open tab already says "Profile": only a local body office's page, which has no tabs, shows the heading. */}
      <h2 id="profile" className="relative min-h-lh w-fit text-section-heading">
        <span className={isLocalOffice(person.level) ? undefined : "sr-only"}>{t(lang, "mla.profile")}</span>
        <Glyph
          name="kathakali"
          size={92}
          className="absolute -top-4 left-full ml-5 size-19.5 max-w-none desk:-top-5.75 desk:size-23"
        />
      </h2>
      {/* The card covers the glyph's lower half, like Figma's declaration cards do. */}
      <Card tone="line" className="relative px-4 py-3.5">
        <p className="text-note wrap-anywhere text-muted-foreground">
          {declaration === "failed"
            ? t(lang, "person.declaration_failed")
            : !declaration
              ? t(lang, isLocalOffice(person.level) ? "person.sec_declaration_not_added" : "person.declaration_not_added")
              : declaration.election
                ? t(lang, "records.declaration.filed", { name, election: declaration.election[lang] })
                : t(lang, "records.declaration.summary", { name })}
        </p>
      </Card>
      {declaration && declaration !== "failed" && <DeclarationDetails lang={lang} declaration={declaration} />}
    </section>
  );
}
