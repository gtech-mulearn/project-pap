import Link from "next/link";
import { PageCrumbs } from "@/components/navigation";
import { LinkRow, PersonRow, PlaceFootnote } from "@/components/sections/places";
import { Button } from "@/components/ui";
import { formatCount, formatPaise } from "@/lib/api/format";
import { browseHref, CATEGORIES, type BrowsePage, type BrowseRow } from "@/lib/browse";
import { localePath, t, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { BrowseFilters } from "./BrowseFilters";

/** With a source, the list item is the card, and the row inside it has no border of its own (#237). */
const CARD = "overflow-hidden rounded-tile border border-line bg-card";
const IN_CARD = "flex-1 rounded-tile border-0 -outline-offset-3";

function Row({ lang, row }: { lang: Lang; row: BrowseRow }) {
  return (
    <li className={cn("flex min-w-0 flex-col", row.source && CARD)}>
      {"person" in row ? (
        <PersonRow lang={lang} person={row.person} former={row.former} className={row.source ? IN_CARD : "flex-1"} />
      ) : (
        <LinkRow lang={lang} row={row.link} className={row.source ? IN_CARD : "flex-1"} />
      )}
      {row.source && (
        <Link
          href={localePath(lang, routes.record(row.source))}
          aria-label={`${t(lang, "records.source")}: ${"person" in row ? row.person.name[lang] : row.link.title[lang]}`}
          className="mb-2 ml-3.75 w-fit py-1 text-row-meta underline underline-offset-4"
        >
          {t(lang, "records.source")}
        </Link>
      )}
    </li>
  );
}

/**
 * Browse and compare records, route /browse (#137): the five categories, the chosen one's filters, how many records
 * match, and the list. Every row opens its record; lists keep the API's order, parties alphabetical (rule 9).
 */
export function BrowseView({ lang, browse }: { lang: Lang; browse: BrowsePage }) {
  const { category, filters, rows, total, totalKey, sanctionedPaise, page, pages } = browse;
  const topic = filters.find((f) => f.name === "topic" && f.value);
  const heading = topic?.options.find((o) => o.value === topic.value)?.label[lang] ?? t(lang, `browse.${category}`);
  const note = category === "parties" ? "browse.note_parties" : category === "topics" && !topic ? "browse.note_topics" : null;

  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <PageCrumbs lang={lang} crumbs={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "browse.title") }]} />
      <h1 className="mt-4 text-list-title-phone leading-tight font-bold desk:text-list-title">{t(lang, "browse.title")}</h1>
      <p className="mt-1 text-body text-muted-foreground">{t(lang, "browse.lead")}</p>

      <nav aria-label={t(lang, "browse.categories")} className="mt-5">
        {/* Equal widths, wide enough for the longest Malayalam name (ജനപ്രതിനിധികൾ). */}
        <ul className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 min-[768px]:w-fit min-[768px]:grid-cols-5">
          {CATEGORIES.map((c) => (
            <li key={c}>
              <Button asChild variant={c === category ? "default" : "outline"} className="w-full px-1 text-chip desk:px-5">
                <Link href={localePath(lang, routes.browse({ category: c }))} aria-current={c === category ? "page" : undefined}>
                  {t(lang, `browse.${c}`)}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      </nav>

      {/* key: the selects start from the new address after Back, Clear or another category. */}
      {filters.length > 0 && <BrowseFilters key={browseHref(browse)} lang={lang} category={category} filters={filters} />}

      <section aria-labelledby="browse-list" className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="browse-list" className="text-section-title">
            {heading}
          </h2>
          {filters.some((f) => f.value) && (
            <Link
              href={localePath(lang, routes.browse({ category }))}
              className="py-1 text-row-meta font-bold underline underline-offset-4 hover:text-emphasis"
            >
              {t(lang, "browse.clear")}
            </Link>
          )}
        </div>
        <p className="mt-1 text-row-meta font-bold">
          {t(lang, totalKey, { count: formatCount(total) })}
          {sanctionedPaise != null && ` · ${t(lang, "browse.sanctioned", { amount: formatPaise(sanctionedPaise, lang) })}`}
        </p>
        {note && <p className="mt-1 text-row-meta text-muted-foreground">{t(lang, note)}</p>}
        {rows.length > 0 ? (
          <ul className="mt-4 grid gap-2.5 desk:grid-cols-2">
            {/* A person can hold two offices, or one twice, so the row's place in the list is its key. */}
            {rows.map((row, i) => (
              <Row key={i} lang={lang} row={row} />
            ))}
          </ul>
        ) : (
          <p className="mt-4 border-2 border-dashed border-border bg-card px-6 py-5.5 text-body">{t(lang, "browse.none")}</p>
        )}
      </section>

      {pages > 1 && (
        <nav aria-label={t(lang, "browse.pages")} className="mt-6 flex flex-wrap items-center gap-3">
          {page > 1 && (
            <Button asChild variant="outline">
              <Link href={localePath(lang, browseHref(browse, page - 1))}>{t(lang, "browse.prev")}</Link>
            </Button>
          )}
          <span className="text-row-meta font-bold">{t(lang, "browse.page", { page, pages })}</span>
          {page < pages && (
            <Button asChild variant="outline">
              <Link href={localePath(lang, browseHref(browse, page + 1))}>{t(lang, "browse.next")}</Link>
            </Button>
          )}
        </nav>
      )}

      <PlaceFootnote lang={lang} />
    </div>
  );
}
