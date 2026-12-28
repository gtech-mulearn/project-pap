import { VerifyMark } from "@/components/ui/VerifyMark";
import Link from "next/link";
import { RipeningCard } from "@/components/sections/places/RipeningCard";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { ManifestoPromises } from "./ManifestoPromises";
import { RecordShell } from "./RecordShell";
import type { ManifestoViewProps } from "./records.types";
import { personLink, personTrail } from "./trail";

/**
 * Desktop and Phone · 17 Manifesto (Figma 595:101475, 595:101885): the promises by status and the list.
 * Year pills, the place, the line under the title and the evidence lines render only when given: the API has none
 * yet (shortcut: promises carry no election year, so live pages show no year pills), only the dev preview does.
 */
export function ManifestoView({ lang, manifesto }: ManifestoViewProps) {
  const { person } = manifesto;
  const title = t(lang, "records.manifesto.title");
  const hrefs = Object.fromEntries(manifesto.rows.map((r) => [r.id, localePath(lang, routes.promise(person.id, r.id))]));

  return (
    <RecordShell
      lang={lang}
      preview={manifesto.preview}
      trail={personTrail(lang, person, [{ label: title }])}
      chain={person.chain}
      eyebrow={title}
      title={title}
      summary={
        manifesto.summary ? (
          <>
            {manifesto.summary[lang]}
            {manifesto.summaryAwaiting && <VerifyMark lang={lang} />}
          </>
        ) : manifesto.front ? (
          t(lang, "records.manifesto.summaryThrough", { party: manifesto.front[lang] })
        ) : (
          t(lang, "records.manifesto.summary", { name: person.name[lang] })
        )
      }
    >
      {manifesto.years && (
        <nav aria-label={t(lang, "records.manifesto.years")} className="mt-5 flex flex-wrap gap-2">
          {manifesto.years.map((y) => (
            <Link
              key={y.href}
              href={localePath(lang, y.href)}
              aria-current={y.current ? "page" : undefined}
              className={cn(
                "inline-flex h-9.5 items-center rounded-full border-2 border-border px-4 text-chip",
                y.current ? "bg-foreground text-card" : "bg-card hover:bg-accent",
              )}
            >
              {y.label[lang]}
            </Link>
          ))}
        </nav>
      )}
      {manifesto.total > 0 && manifesto.front && (
        <p className="mt-6 text-row-meta text-muted-foreground">
          {t(lang, "person.stood_on_front_manifesto", { front: manifesto.front[lang] })}
        </p>
      )}
      {manifesto.total > 0 ? (
        <ManifestoPromises
          lang={lang}
          title={t(lang, "records.manifesto.count", { n: String(manifesto.total), name: (manifesto.place ?? person.name)[lang] })}
          total={manifesto.total}
          counts={manifesto.counts}
          rows={manifesto.rows}
          hrefs={hrefs}
          note={manifesto.note?.[lang]}
          all={manifesto.all?.[lang]}
          sample={manifesto.preview}
        />
      ) : (
        <RipeningCard
          lang={lang}
          className="mt-16"
          body={t(lang, "placePage.notAdded", { what: t(lang, "records.manifesto.what") })}
          link={personLink(lang, person)}
        />
      )}
    </RecordShell>
  );
}
