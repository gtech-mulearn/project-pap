import { RipeningCard } from "@/components/sections/places/RipeningCard";
import { t } from "@/lib/i18n";
import { RecordShell } from "./RecordShell";
import type { DeclarationViewProps } from "./records.types";
import { personLink, personTrail } from "./trail";

/**
 * Desktop and Phone · 16 / 16a Full declaration (Figma 595:98837, 595:100251). The API lists a person's affidavits
 * but none is loaded yet, so the page says so in the "Still ripening" card.
 * shortcut: personal details, education, assets and cases are not drawn: the affidavit's fields are not published by
 * the API yet; add those panels once GET /people/{id} returns them.
 */
export function DeclarationView({ lang, person }: DeclarationViewProps) {
  const title = t(lang, "records.declaration.title");
  return (
    <RecordShell
      lang={lang}
      trail={personTrail(lang, person, [{ label: title }])}
      chain={person.chain}
      eyebrow={t(lang, "records.profile")}
      title={title}
      glyph="kathakali"
      summary={t(lang, "records.declaration.summary", { name: person.name[lang] })}
    >
      <RipeningCard lang={lang} className="mt-16" body={person.declaration[lang]} link={personLink(lang, person)} />
    </RecordShell>
  );
}
