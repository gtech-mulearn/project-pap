import { VerifyMark } from "@/components/ui/VerifyMark";
import Link from "next/link";
import { CorporationIcon } from "@/components/icons";
import { Glyph } from "@/components/art/Glyph";
import { PlaceSection } from "@/components/cards/PlaceSection";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import { otherLang } from "@/lib/api/format";
import { v6Href } from "@/lib/district";
import { localePath, t, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { RecordBadge } from "./RecordBadge";
import { RecordShell } from "./RecordShell";
import { RecordTimeline } from "./RecordTimeline";
import { SourceCard } from "./SourceCard";
import type { PromiseViewProps } from "./records.types";
import { personTrail } from "./trail";

/**
 * Desktop and Phone · 18 / 18a Promise (Figma 595:103107, 595:104642): its status and the official records behind it,
 * or "No official record yet", and the project behind it. The records are the ones the promise's facts cite.
 * The manifesto page line, the project card, the documented progress and the government's statements (v1.2) render
 * only when the API gives them; statements sit apart from the status, labelled as the government's (§2.5).
 */
export function PromiseView({ lang, entry }: PromiseViewProps) {
  const { person, issuer, promise, sources, project, statements } = entry;
  const title = promise.title[lang];
  const titleLang = otherLang(promise.titleLangs, lang);
  const manifesto = t(lang, "records.manifesto.title");
  const trail = person
    ? personTrail(lang, person, [{ label: manifesto, href: localePath(lang, routes.manifesto(person.id)) }, { label: title, lang: titleLang }])
    : [
        { label: t(lang, "records.home"), href: localePath(lang, "/") },
        ...(issuer ? [{ label: issuer.name[lang], href: issuer.href && localePath(lang, issuer.href) }] : []),
        { label: title, lang: titleLang },
      ];
  const note = promise.status === "idle" ? null : (`records.promise.note.${promise.status}` as MessageKey);

  return (
    <RecordShell
      lang={lang}
      trail={trail}
      chain={person?.chain}
      changesId={promise.id}
      eyebrow={promise.topic?.[lang] ?? manifesto}
      title={title}
      titleLang={titleLang}
      titleAwaiting={promise.titleAwaiting}
      summary={
        <>
          {entry.source && <span>{entry.source[lang]}</span>}
          <RecordBadge status={promise.status} label={promise.statusLabel[lang]} />
          {/* Figma: the steaming puttu perches on "In progress" only */}
          {promise.status === "going" && <Glyph name="puttu-steam" size={58} className="-my-4" />}
        </>
      }
    >
      {entry.front && (
        <p className="mt-6 text-row-meta text-muted-foreground">
          {t(lang, "person.stood_on_front_manifesto", { front: entry.front[lang] })}
        </p>
      )}
      <div className="mt-8 flex flex-col gap-10 desk:mt-10 desk:flex-row desk:items-start desk:gap-6">
        <PlaceSection title={t(lang, "records.promise.records")} className="flex-1 desk:max-w-207.5">
          {entry.progress && (
            <div className="flex flex-col gap-1.5">
              <p className="text-row-title">{entry.progress.label[lang]}</p>
              {entry.progress.share !== null && (
                <span
                  role="img"
                  aria-label={entry.progress.label[lang]}
                  className="block h-2.5 overflow-hidden rounded-full border-2 border-border bg-card desk:max-w-100"
                >
                  <span className="block h-full bg-badge-going-fg" style={{ width: `${Math.round(entry.progress.share * 100)}%` }} />
                </span>
              )}
            </div>
          )}
          {sources.length > 0 ? (
            <RecordTimeline lang={lang} records={sources} />
          ) : (
            <p className="border-2 border-dashed border-border bg-card px-4 py-4 text-body desk:max-w-100">
              {t(lang, "records.promise.noRecord")}
            </p>
          )}
          {note && <p className="rounded-md border-2 border-border bg-badge-going-bg px-3 py-2.5 text-chip">{t(lang, note)}</p>}
          {statements && statements.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              <h3 className="text-panel-title">{t(lang, "records.promise.statements")}</h3>
              <p className="text-row-meta text-muted-foreground">{t(lang, "records.promise.statementsNote")}</p>
              <ul className="flex flex-col gap-2">
                {statements.map((g) => (
                  <li key={g.id} className="rounded-md border-2 border-dashed border-border bg-card px-3.5 py-3">
                    <p className="text-row-title">
                      {g.text[lang]}
                      {g.awaiting && <> <VerifyMark lang={lang} /></>}
                    </p>
                    <p className="text-row-meta text-muted-foreground">{[g.by?.[lang], g.on].filter(Boolean).join(" · ")}</p>
                    {g.source && <SourceCard lang={lang} record={g.source} className="mt-2" />}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </PlaceSection>
        {project && (
          <aside className="shrink-0 desk:w-95">
            <PlaceSection title={t(lang, "records.promise.project")}>
              <Item asChild variant="row" size="row">
                <Link href={v6Href(lang, project.href)}>
                  <ItemMedia variant="chip">
                    <CorporationIcon className="size-9.5" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{project.title[lang]}</ItemTitle>
                    <ItemDescription>{project.caption[lang]}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <RecordBadge status={project.status} label={project.statusLabel[lang]} />
                  </ItemActions>
                </Link>
              </Item>
            </PlaceSection>
          </aside>
        )}
      </div>
    </RecordShell>
  );
}
