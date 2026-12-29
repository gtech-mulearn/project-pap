import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes, searchHref } from "@/lib/routes";
import { displayQuery, summary } from "@/lib/search";
import { searchCopy, type PersonRecord, type PlaceRecord, type ProjectRecord, type SearchRecord, type SourceSearchRecord } from "@/data/search";
import { liveCopy } from "@/data/live-copy";
import { loadSearch, MIN_QUERY_LENGTH } from "@/lib/api/adapters/search";
import { ApiErrorState } from "@/components/api/ApiErrorState";
import { site } from "@/data/site";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { PersonRow } from "@/components/ui/PersonRow";

type SearchParams = Promise<{ q?: string | string[] }>;

function readQuery(q: string | string[] | undefined) {
  return (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const [lang, { q }] = await Promise.all([getLang(), searchParams]);
  const query = readQuery(q);
  // An empty query redirects to Home (see the page below); this title is never shown.
  const heading = query ? searchCopy.title[lang](displayQuery(query, lang)) : searchCopy.crumb[lang];
  return { title: `${heading} · ${site.name[lang]}` };
}

/**
 * A – Find → 02 Search results, route /search?q=…
 * Desktop (≥1024): Figma 194:3011 (EN) / 194:3242 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:3136 (EN) / 194:3367 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * Each result block is a slot: shown only when it has results; a query with no matches shows "0 results".
 * Figma has no empty-search screen: /search and /search?q= (blank) redirect to 01 Home, where searching starts.
 * Results from GET /api/v1/search (English and Malayalam, typing errors tolerated); a one-letter query asks for more.
 */
export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const [lang, { q }] = await Promise.all([getLang(), searchParams]);
  const query = readQuery(q);
  if (!query) redirect(routes.home);
  let results: SearchRecord[];
  try {
    ({ results } = await loadSearch(query));
  } catch (error) {
    return <ApiErrorState lang={lang} error={error} retryHref={searchHref(query)} />;
  }
  const tooShort = query.length < MIN_QUERY_LENGTH;
  const people = results.filter((r): r is PersonRecord => r.kind === "person");
  const places = results.filter((r): r is PlaceRecord => r.kind === "place");
  const projects = results.filter((r): r is ProjectRecord => r.kind === "project");
  const sources = results.filter((r): r is SourceSearchRecord => r.kind === "source");

  return (
    <>
      <SiteHeader lang={lang} variant="page" />
      <Breadcrumb lang={lang} trail={[{ label: searchCopy.crumb }]} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <h1 className="t-h2 w-full text-ink">{searchCopy.title[lang](displayQuery(query, lang))}</h1>
          <p className="t-body w-full text-body">{tooShort ? liveCopy.search.tooShort[lang] : summary(results, lang)}</p>
        </div>

        {people.length > 0 && (
          <Block title={searchCopy.blocks.person[lang]}>
            {/* Stacked, full width, as the Places block: the API can return many people (up to 12), and side by side
                each row shrank to ~150 px with one character per line */}
            <div className="flex w-full flex-col items-start gap-3">
              {people.map((p) => (
                <PersonRow
                  lang={lang}
                  key={p.id}
                  href={p.href}
                  initials={p.initials}
                  photo={p.photo}
                  party={p.party}
                  label={p.label[lang]}
                  name={p.title[lang]}
                  role={p.caption[lang]}
                  className="w-full"
                />
              ))}
            </div>
          </Block>
        )}

        {places.length > 0 && (
          <Block title={searchCopy.blocks.place[lang]}>
            <div className="flex w-full flex-col items-start gap-3">
              {places.map((p) => (
                <ListRow key={p.id} href={p.href} icon={p.icon} label={p.label[lang]} title={p.title[lang]} caption={p.caption[lang]} />
              ))}
            </div>
          </Block>
        )}

        {projects.length > 0 && (
          <Block title={searchCopy.blocks.project[lang]}>
            <div className="flex w-full flex-col items-start gap-3">
              {projects.map((p) => (
                <ListRow key={p.id} href={p.href} icon={p.icon} label={p.label[lang]} title={p.title[lang]} caption={p.caption[lang]} />
              ))}
            </div>
          </Block>
        )}

        {sources.length > 0 && (
          <Block title={searchCopy.blocks.source[lang]}>
            <div className="flex w-full flex-col items-start gap-3">
              {sources.map((p) => (
                <ListRow key={p.id} href={p.href} icon={p.icon} label={p.label[lang]} title={p.title[lang]} caption={p.caption[lang]} />
              ))}
            </div>
          </Block>
        )}
      </main>
    </>
  );
}
