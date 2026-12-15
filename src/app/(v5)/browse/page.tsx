import type { Metadata } from "next";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { browseCopy, electionFilterCopy } from "@/data/browse";
import { loadBrowse, type BrowseData } from "@/lib/api";
import { ELECTION_NOW, ElectionFilter, electionFilterOptions, electionView, findElection } from "@/features/elections";
import { ApiErrorState } from "@/components/api/ApiErrorState";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { Alert, AlertDescription, Block, ListRow, StatTile } from "@/components/ui/index.v5";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: `${browseCopy.pageName[lang]} · ${site.name[lang]}` };
}

/**
 * B – Places → 03 Browse by place, route /browse (Ernakulam district); `?election=` picks the election filter.
 * Desktop (≥1024): Figma 194:5659 (EN) / 194:6014 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:5846 (EN) / 194:6201 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * Rows and figures from the PAP API (lib/api/adapters/browse.ts); tiles without data yet show "—" / "Not added yet".
 */
export default async function BrowsePage({ searchParams }: PageProps<"/browse">) {
  const [lang, { election: electionValue }] = await Promise.all([getLang(), searchParams]);
  // No param, "none" or an unknown value is "Now"
  const election = findElection(electionValue);
  const selectedElection = election?.key ?? ELECTION_NOW;
  let data: BrowseData;
  try {
    data = await loadBrowse(electionView(election));
  } catch (error) {
    return <ApiErrorState lang={lang} error={error} retryHref={routes.browse({ election: election?.key })} />;
  }
  const { glance: glanceStats, lokSabha, lokSabhaNotice } = data;

  return (
    <>
      <SiteHeader lang={lang} variant="page" current="browse" phoneTitle={browseCopy.phoneTitle[lang]} />
      <Breadcrumb
        lang={lang}
        withHome={false}
        trail={[{ label: browseCopy.crumbs.kerala, href: routes.home }, { label: browseCopy.crumbs.district }]}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{browseCopy.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{browseCopy.title[lang]}</h1>
          <p className="t-body w-full text-body">{browseCopy.intro[lang]}</p>
        </div>

        {/* Slot · At a glance — phone: tiles wrap two per row (156 px in the 390 frame).
            Desktop ≥1280: four in a row (1440 frame). 1024–1279 (no frame): 2 × 2, as four tiles break words there.
            Tiles in a row share one height (items-stretch), so a two-line label does not leave uneven boxes. */}
        <Block title={browseCopy.blocks.glance[lang]}>
          <div className="flex w-full flex-wrap content-start items-stretch gap-3 xl:flex-nowrap">
            {glanceStats.map((s) => (
              <StatTile
                key={s.id}
                icon={s.icon}
                label={s.label[lang]}
                value={s.value[lang]}
                caption={s.caption[lang]}
                className="w-[calc(50%-6px)] max-w-[156px] shrink-0 desktop:max-w-none xl:w-auto xl:min-w-px xl:flex-1 xl:shrink"
              />
            ))}
          </div>
        </Block>

        {/* Election filter: not in Figma 03, awaiting owner approval. The choice is kept in ?election= and passed on in
            the seat links; a Lok Sabha election shows that term's MPs, with a notice (lib/api/adapters/browse.ts). */}
        <Block
          title={browseCopy.blocks.lokSabha[lang]}
          aside={
            <ElectionFilter
              label={electionFilterCopy.label[lang]}
              current={selectedElection}
              options={electionFilterOptions(lang)}
            />
          }
        >
          {lokSabhaNotice && (
            <Alert variant="info" role="status">
              <AlertDescription className="t-caption">{lokSabhaNotice[lang]}</AlertDescription>
            </Alert>
          )}
          <div className="flex w-full flex-col items-start gap-3">
            {lokSabha.map((p) => (
              <ListRow key={p.id} href={p.href} icon={p.icon} title={p.title[lang]} caption={p.caption[lang]} />
            ))}
          </div>
        </Block>
      </main>
    </>
  );
}
