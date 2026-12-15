import Link from "next/link";
import { CorporationIcon } from "@/components/icons";
import { Glyph } from "@/components/sections/places/Glyph";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui";
import { v6Href } from "@/lib/district";
import { localePath, t, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { RecordBadge } from "./RecordBadge";
import { RecordShell } from "./RecordShell";
import { RecordTimeline } from "./RecordTimeline";
import type { PromiseViewProps } from "./records.types";
import { personTrail } from "./trail";

/**
 * Desktop and Phone · 18 / 18a Promise (Figma 595:103107, 595:104642): its status and the official records behind it,
 * or "No official record yet", and the project behind it. The records are the ones the promise's facts cite.
 * The manifesto page line and the project card render only when given (the API has neither yet).
 */
export function PromiseView({ lang, entry }: PromiseViewProps) {
  const { person, promise, sources, project } = entry;
  const title = promise.title[lang];
  const manifesto = t(lang, "records.manifesto.title");
  const note = promise.status === "idle" ? null : (`records.promise.note.${promise.status}` as MessageKey);

  return (
    <RecordShell
      lang={lang}
      preview={entry.preview}
      trail={personTrail(lang, person, [{ label: manifesto, href: localePath(lang, routes.manifesto(person.id)) }, { label: title }])}
      chain={person.chain}
      eyebrow={promise.topic?.[lang] ?? manifesto}
      title={title}
      summary={
        <>
          {entry.source && <span>{entry.source[lang]}</span>}
          <RecordBadge status={promise.status} label={promise.statusLabel[lang]} />
          {/* Figma: the steaming puttu perches on "In progress" only */}
          {promise.status === "going" && <Glyph name="puttu-steam" size={58} className="-my-4" />}
        </>
      }
    >
      <div className="mt-8 flex flex-col gap-10 desk:mt-10 desk:flex-row desk:items-start desk:gap-6">
        <PlaceSection title={t(lang, "records.promise.records")} className="flex-1 desk:max-w-207.5">
          {sources.length > 0 ? (
            <RecordTimeline lang={lang} records={sources} />
          ) : (
            <p className="border-2 border-dashed border-border bg-card px-4 py-4 text-body desk:max-w-100">
              {t(lang, "records.promise.noRecord")}
            </p>
          )}
          {note && <p className="rounded-md border-2 border-border bg-badge-going-bg px-3 py-2.5 text-chip">{t(lang, note)}</p>}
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
