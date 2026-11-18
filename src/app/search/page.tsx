import type { Metadata } from "next";
import { getLang } from "@/lib/get-lang";
import { displayQuery, searchRecords, summary } from "@/lib/search";
import { searchCopy, type PersonRecord, type PlaceRecord, type ProjectRecord } from "@/data/search";
import { site } from "@/data/site";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { PersonRow } from "@/components/ui/PersonRow";
import { SearchField } from "@/components/ui/SearchField";

type SearchParams = Promise<{ q?: string | string[] }>;

function readQuery(q: string | string[] | undefined) {
  return (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const [lang, { q }] = await Promise.all([getLang(), searchParams]);
  const query = readQuery(q);
  const heading = query ? searchCopy.title[lang](displayQuery(query, lang)) : searchCopy.crumb[lang];
  return { title: `${heading} · ${site.name[lang]}` };
}

/**
 * A – Find → 02 Search results, route /search?q=…
 * Desktop (≥1024): Figma 194:3011 (EN) / 194:3242 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:3136 (EN) / 194:3367 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * Each result block is a slot: shown only when it has results.
 */
export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const [lang, { q }] = await Promise.all([getLang(), searchParams]);
  const query = readQuery(q);
  const results = searchRecords(query);
  const people = results.filter((r): r is PersonRecord => r.kind === "person");
  const places = results.filter((r): r is PlaceRecord => r.kind === "place");
  const projects = results.filter((r): r is ProjectRecord => r.kind === "project");

  return (
    <>
      <SiteHeader lang={lang} variant="page" />
      <Breadcrumb lang={lang} trail={[{ label: searchCopy.crumb }]} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <h1 className="t-h2 w-full text-ink">
            {query ? searchCopy.title[lang](displayQuery(query, lang)) : searchCopy.crumb[lang]}
          </h1>
          {query ? (
            <p className="t-body w-full text-body">{summary(results, lang)}</p>
          ) : (
            // No Figma frame for an empty query: offer the same Search field used on Home.
            <SearchField
              placeholder={site.searchPlaceholder[lang]}
              label={site.searchLabel[lang]}
              className="mt-3 w-full desktop:w-[490px]"
            />
          )}
        </div>

        {people.length > 0 && (
          <Block title={searchCopy.blocks.person[lang]}>
            <div className="flex w-full flex-col items-start gap-3 desktop:flex-row">
              {people.map((p) => (
                <PersonRow
                  key={p.id}
                  href={p.href}
                  initials={p.initials}
                  party={p.party}
                  label={p.label[lang]}
                  name={p.title[lang]}
                  role={p.caption[lang]}
                  className="w-full desktop:w-auto desktop:min-w-px desktop:flex-1"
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
      </main>
    </>
  );
}
