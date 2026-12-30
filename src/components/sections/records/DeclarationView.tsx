import Link from "next/link";
import { VerifyMark } from "@/components/ui/VerifyMark";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { RipeningCard } from "@/components/sections/places/RipeningCard";
import { liveCopy } from "@/data/live-copy";
import { formatPaise } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { RecordBadge } from "./RecordBadge";
import { RecordShell } from "./RecordShell";
import { SourceCard } from "./SourceCard";
import { StatCards } from "./StatCards";
import type { DeclarationViewProps } from "./records.types";
import { personLink, personTrail } from "./trail";

/**
 * Desktop and Phone · 16 / 16a Full declaration (Figma 595:98837, 595:100251): the latest affidavit (v1.2
 * GET /affidavits/{id}), everything as declared. Until one is loaded, the "Still ripening" card says so.
 * Father's and mother's names are not drawn: the API does not publish them.
 */
export function DeclarationView({ lang, person, declaration }: DeclarationViewProps) {
  const title = t(lang, "records.declaration.title");
  const notAdded = liveCopy.notAddedYet[lang];
  const d = declaration;
  // The totals the form states (#100). They stand beside the list and are never worked out from it.
  const stated = [
    d?.declaredCaseCount != null && t(lang, "records.declaration.statedPending", { n: d.declaredCaseCount }),
    d?.declaredConvictionCount != null && t(lang, "records.declaration.statedConvictions", { n: d.declaredConvictionCount }),
  ].filter(Boolean);
  return (
    <RecordShell
      lang={lang}
      trail={personTrail(lang, person, [{ label: title }])}
      chain={person.chain}
      eyebrow={t(lang, "records.profile")}
      title={title}
      glyph="kathakali"
      summary={
        d?.election
          ? t(lang, "records.declaration.filed", { name: person.name[lang], election: d.election[lang] })
          : t(lang, "records.declaration.summary", { name: person.name[lang] })
      }
    >
      {!d ? (
        <RipeningCard lang={lang} className="mt-16" body={person.declaration[lang]} link={personLink(lang, person)} />
      ) : (
        <div className="mt-8 flex flex-col gap-3 desk:mt-10">
          <PlaceSection tone="panel" title={t(lang, "records.declaration.personal")}>
            {d.personal.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {d.personal.map(({ id, value }) => (
                  <li key={id} className="min-w-31 rounded-md border border-line bg-card px-2.5 py-2.5">
                    <span className="block text-caption text-muted-foreground">{t(lang, `records.declaration.${id}`)}</span>
                    <span className="text-row-title">
                      {id === "age" ? t(lang, "records.declaration.ageYears", { n: value.value[lang] }) : value.value[lang]}
                      {value.awaiting && <> <VerifyMark lang={lang} /></>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-note text-muted-foreground">{notAdded}</p>
            )}
          </PlaceSection>

          <PlaceSection tone="panel" title={t(lang, "records.declaration.education")}>
            {d.education.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {d.education.map((e) => (
                  <li key={e.id} className="text-row-title">
                    {e.title[lang]}
                    {e.year && <span className="text-row-meta text-muted-foreground"> · {e.year}</span>}
                    {e.awaiting && <> <VerifyMark lang={lang} /></>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-note text-muted-foreground">{notAdded}</p>
            )}
            {d.highestEducation && (
              <p className="text-row-meta text-muted-foreground">
                {t(lang, "records.declaration.highest", { level: d.highestEducation[lang] })}
              </p>
            )}
          </PlaceSection>

          <PlaceSection tone="panel" title={t(lang, "records.declaration.money")}>
            <StatCards
              lang={lang}
              className="desk:grid-cols-3"
              cards={d.money.map((m) => ({
                id: m.id,
                label: t(lang, `records.declaration.${m.id}`),
                value: m.paise === null ? notAdded : formatPaise(m.paise, lang),
                awaitingVerification: m.paise !== null && m.awaiting,
              }))}
            />
            <p className="text-row-meta text-muted-foreground">
              {t(lang, d.moneyOwnOnly ? "records.declaration.moneyNote" : "records.declaration.asDeclared")}
            </p>
          </PlaceSection>

          <PlaceSection tone="panel" title={t(lang, "records.declaration.cases")}>
            {stated.length > 0 ? (
              <p className="text-row-title">
                {t(lang, "records.declaration.stated")} {stated.join(" · ")}
                {d.declaredCountsAwaiting && <> <VerifyMark lang={lang} /></>}
              </p>
            ) : (
              <p className="text-note text-muted-foreground">{t(lang, "records.declaration.noTotal")}</p>
            )}
            {d.cases.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {d.cases.map((c, i) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-md border border-line bg-card px-3.5 py-3">
                    <RecordBadge status="going" label={c.status[lang]} />
                    <span className="min-w-0 wrap-anywhere">
                      <span className="block text-row-title">
                        {t(lang, "records.declaration.case", { n: i + 1, number: c.number })}
                        {c.awaiting && <> <VerifyMark lang={lang} /></>}
                      </span>
                      <span className="block text-row-meta text-muted-foreground">
                        {[c.court?.[lang], c.sections].filter(Boolean).join(" · ")}
                      </span>
                      {c.courtCheck && <span className="block text-row-meta text-muted-foreground">{c.courtCheck[lang]}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : d.declaredCaseCount === 0 && !d.declaredConvictionCount ? (
              <p className="text-note text-muted-foreground">{t(lang, "records.declaration.noCases")}</p>
            ) : (
              // The API gives no reason for a missing list, so the page gives none: it links the form (#132).
              <p className="text-note text-muted-foreground">
                {t(lang, "records.declaration.casesNotListed")}
                {d.source && (
                  <>
                    {" "}
                    <Link href={localePath(lang, routes.record(d.source.id))} className="underline underline-offset-4">
                      {t(lang, "records.declaration.source")}
                    </Link>
                  </>
                )}
              </p>
            )}
            {stated.length > 0 && d.cases.length > 0 && (
              <p className="text-row-meta text-muted-foreground">{t(lang, "records.declaration.statedNote")}</p>
            )}
            <p className="text-row-meta text-muted-foreground">{t(lang, "records.declaration.casesNote")}</p>
          </PlaceSection>

          {d.source && <SourceCard lang={lang} record={d.source} className="mt-3" />}
        </div>
      )}
    </RecordShell>
  );
}
