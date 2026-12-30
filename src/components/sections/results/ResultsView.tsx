import Link from "next/link";
import { PageCrumbs } from "@/components/navigation";
import { FilterForm } from "@/components/sections/browse/BrowseFilters";
import { LinkRow, PlaceFootnote } from "@/components/sections/places";
import { Button } from "@/components/ui";
import { formatCount } from "@/lib/api/format";
import { localePath, t, type Lang } from "@/lib/i18n";
import { resultsHref, type ResultsPage } from "@/lib/results";
import { routes } from "@/lib/routes";

/** Election results, route /results (#115): choose an election or a seat, and open one seat's result. */
export function ResultsView({ lang, results }: { lang: Lang; results: ResultsPage }) {
  const { election, place, elections, places, rows, total, page, pages } = results;
  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <PageCrumbs lang={lang} crumbs={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "results.title") }]} />
      <h1 className="mt-4 text-list-title-phone leading-tight font-bold desk:text-list-title">{t(lang, "results.title")}</h1>
      <p className="mt-1 text-body text-muted-foreground">{t(lang, "results.lead")}</p>

      {/* key: the selects start from the new address after Back or Clear. */}
      <FilterForm
        key={resultsHref(results)}
        lang={lang}
        path={routes.results()}
        fields={[
          { name: "election", value: election, options: elections, label: t(lang, "results.election"), all: t(lang, "results.allElections") },
          { name: "place", value: place, options: places, label: t(lang, "results.seat"), all: t(lang, "results.allSeats") },
        ]}
      />

      <section aria-labelledby="results-list" className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="results-list" className="text-section-title">
            {t(lang, "results.count", { count: formatCount(total) })}
          </h2>
          {(election || place) && (
            <Link href={localePath(lang, routes.results())} className="py-1 text-row-meta font-bold underline underline-offset-4 hover:text-emphasis">
              {t(lang, "browse.clear")}
            </Link>
          )}
        </div>
        {rows.length > 0 ? (
          <ul className="mt-4 grid gap-2.5 desk:grid-cols-2">
            {rows.map((row) => (
              <li key={row.id} className="flex min-w-0 flex-col">
                <LinkRow lang={lang} row={row} className="flex-1" />
              </li>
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
              <Link href={localePath(lang, resultsHref(results, page - 1))}>{t(lang, "browse.prev")}</Link>
            </Button>
          )}
          <span className="text-row-meta font-bold">{t(lang, "browse.page", { page, pages })}</span>
          {page < pages && (
            <Button asChild variant="outline">
              <Link href={localePath(lang, resultsHref(results, page + 1))}>{t(lang, "browse.next")}</Link>
            </Button>
          )}
        </nav>
      )}

      <PlaceFootnote lang={lang} />
    </div>
  );
}
