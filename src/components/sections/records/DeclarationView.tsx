import { RipeningCard } from "@/components/sections/places/RipeningCard";
import { t } from "@/lib/i18n";
import { DeclarationDetails } from "./DeclarationDetails";
import { RecordShell } from "./RecordShell";
import type { DeclarationViewProps } from "./records.types";
import { personLink, personTrail } from "./trail";

/**
 * Desktop and Phone · 16 / 16a Full declaration (Figma 595:98837, 595:100251): the latest affidavit (v1.2
 * GET /affidavits/{id}), everything as declared. Until one is loaded, the "Still ripening" card says so.
 */
export function DeclarationView({ lang, person, declaration }: DeclarationViewProps) {
  const title = t(lang, "records.declaration.title");
  return (
    <RecordShell
      lang={lang}
      trail={personTrail(lang, person, [{ label: title }])}
      chain={person.chain}
      eyebrow={t(lang, "records.profile")}
      title={title}
      glyph="kathakali"
      summary={
        declaration?.election
          ? t(lang, "records.declaration.filed", { name: person.name[lang], election: declaration.election[lang] })
          : t(lang, "records.declaration.summary", { name: person.name[lang] })
      }
    >
      {!declaration ? (
        <RipeningCard lang={lang} className="mt-16" body={person.declaration[lang]} link={personLink(lang, person)} />
      ) : (
        <DeclarationDetails lang={lang} declaration={declaration} className="mt-8 desk:mt-10" />
      )}
    </RecordShell>
  );
}
