import Link from "next/link";
import { PageCrumbs } from "@/components/navigation";
import { Select } from "@/components/sections/changes/ChangesView";
import { PlaceFootnote } from "@/components/sections/places";
import { Button } from "@/components/ui";
import { formatCount } from "@/lib/api/format";
import { ACTIONS, contributionsHref, type ContributionsPage } from "@/lib/contributions";
import { localePath, t, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { ContributionsList } from "./ContributionsList";

/**
 * What was done to the facts, route /contributors (#139; no Figma frame, so it follows the change log). It names
 * nobody: whether contributors may be named is not decided yet.
 */
export function ContributionsView({ lang, page }: { lang: Lang; page: ContributionsPage }) {
  const { filters, total, next, lost } = page;
  const { action, after } = filters;
  const heading = t(lang, action ? `contributions.${action}` : "contributions.all");
  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <PageCrumbs lang={lang} crumbs={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "contributions.title") }]} />
      <h1 className="mt-4 text-list-title-phone leading-tight font-bold desk:text-list-title">{t(lang, "contributions.title")}</h1>
      <p className="mt-1 text-body text-muted-foreground">{t(lang, "contributions.lead")}</p>

      {/* key: the select starts from the new address after Back. The form has no `after`: another filter starts from the newest. */}
      <form
        key={contributionsHref(filters)}
        action={localePath(lang, routes.contributions())}
        aria-label={t(lang, "browse.filters")}
        className="mt-6 grid items-end gap-3.5 border-b border-line pb-6 min-[560px]:max-desk:grid-cols-2 desk:flex"
      >
        <Select
          name="action"
          label={t(lang, "contributions.action")}
          value={action}
          options={[["", t(lang, "contributions.all")], ...ACTIONS.map((a): [string, string] => [a, t(lang, `contributions.${a}`)])]}
        />
        <Button type="submit" className="max-desk:w-full">
          {t(lang, "browse.apply")}
        </Button>
      </form>

      <section aria-labelledby="contributions-list" className="mt-6">
        <h2 id="contributions-list" className="text-section-title">
          {heading}
          {total !== null && `: ${formatCount(total)}`}
        </h2>
        {lost ? (
          <p role="alert" className="mt-4 border-2 border-dashed border-border bg-card px-6 py-5.5 text-body">
            {t(lang, "contributions.lost")}
          </p>
        ) : (
          <ContributionsList lang={lang} rows={page.rows} />
        )}
      </section>

      {/* As on the change log: the API pages by "after this row", so there is a way on and a way back to the start. */}
      {(after || next) && (
        <nav aria-label={t(lang, "browse.pages")} className="mt-6 flex flex-wrap items-center gap-3">
          {after && (
            <Button asChild variant="outline">
              <Link href={localePath(lang, contributionsHref({ action }))} prefetch={false}>
                {t(lang, "changes.newest")}
              </Link>
            </Button>
          )}
          {next && (
            <Button asChild variant="outline">
              <Link href={localePath(lang, contributionsHref({ action, after: next }))} prefetch={false}>
                {t(lang, "browse.next")}
              </Link>
            </Button>
          )}
        </nav>
      )}

      <PlaceFootnote lang={lang} />
    </div>
  );
}
