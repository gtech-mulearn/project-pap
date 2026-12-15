import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { routes, type FundYear } from "@/lib/routes";
import { placeCopy } from "@/data/places";
import { site } from "@/data/site";
import { defaultYear, fundsCopy, fundYears, type FundsPage, type FundsYear } from "@/data/funds";
import { manifestoCopy } from "@/data/manifestos";
import type { Crumb } from "@/components/navigation/Breadcrumb";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { Fact } from "@/components/ui/Fact";
import { MoneyRow } from "@/components/ui/MoneyRow";
import { RecordCard } from "@/components/ui/RecordCard";
import { TabLinks } from "@/components/ui/TabLinks";
import { VerifyMark } from "@/components/ui/VerifyMark";

/**
 * F – Funds and debt → T8 Money (18 MLA funds, 19 Local body funds and debt, 24 MP fund).
 * Desktop (≥1024): Figma 18 194:13031 (EN) / 194:13212 (ML); 19 194:13393 / 194:13610; 24 213:4980 / 213:5092
 *                  — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 18 194:13131 (EN) / 194:13312 (ML); 19 194:13511 / 194:13728; 24 213:5204 / 213:5296
 *                  — Main px 16, pt 16, pb 32, gap 20.
 * Year tabs are links (?year=): all three of Figma's years; a year without figures shows a "no records" card instead.
 * Slots without data are not rendered:
 * money card Head (hidden on 18 and 24), card note (19), page note (18, 24), Debt and Source cards (19), projects link (18, 24).
 * The last line says the figures are sample data: the footer that said so on every page was removed (24 Nov 2026).
 */
export function FundsView({
  lang,
  page,
  year,
  yearHref,
}: {
  lang: Lang;
  page: FundsPage;
  /** The selected tab and its figures (none for a year without records). */
  year: { year: FundYear; data?: FundsYear };
  /** Address of a year's tab (the default year's tab has no ?year=). */
  yearHref: (year?: FundYear) => string;
}) {
  const fallback = defaultYear(page);
  const data = year.data;
  const trail: Crumb[] = [
    { label: placeCopy.crumbs.kerala, href: routes.browse() },
    { label: placeCopy.crumbs.district, href: routes.browse() },
    ...page.parents.map((p) => ({ label: p.name, href: p.href })),
    { label: page.owner.name, href: page.owner.href }, // 18: the MLA (go:08); 19: the municipality (go:05); 24: the MP (go:09)
    { label: page.eyebrow },
  ];

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={page.title[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={page.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
        rowFrom={page.chain.length > 3 ? "wide" : "xl"}
      />
      <Breadcrumb lang={lang} withHome={false} trail={trail} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{page.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{page.title[lang]}</h1>
          <p className="t-body w-full text-body">{page.intro[lang]}</p>
        </div>

        <TabLinks
          label={fundsCopy.yearsLabel[lang]}
          tabs={fundYears.map((y) => ({
            label: y,
            href: yearHref(y === fallback ? undefined : y),
            current: y === year.year,
          }))}
        />

        {!data && (
          <Block>
            <p className="t-body w-full text-body">{fundsCopy.noRecords[lang].replace("{year}", year.year)}</p>
          </Block>
        )}

        {data && (
          <Block title={data.title?.[lang]}>
            {data.rows.map((r) => (
              <MoneyRow
                key={r.id}
                label={r.label[lang]}
                value={r.value[lang]}
                verifyLabel={r.awaitingVerification ? placeCopy.awaitingVerification[lang] : undefined}
              />
            ))}
            {data.note && <p className="t-caption w-full text-muted-foreground">{data.note[lang]}</p>}
          </Block>
        )}

        {/* Debt — facts wrap: gap 12 × 24 desktop, 12 × 16 phone (as on 13). "?" follows a figure awaiting verification. */}
        {data?.debt && (
          <Block title={fundsCopy.debt[lang]}>
            <div className="flex w-full flex-wrap content-start items-start gap-x-4 gap-y-3 desktop:gap-x-6">
              {data.debt.map((f) =>
                f.awaitingVerification ? (
                  // Fact with the "?" right after the value (Fact itself has no mark; E – Projects also edits Fact)
                  <div key={f.id} className="flex shrink-0 flex-col items-start gap-1 whitespace-nowrap">
                    <p className="t-caption text-muted-foreground">{f.label[lang]}</p>
                    <p className="t-strong flex items-center gap-2 text-ink">
                      {f.value[lang]}
                      <span className="sr-only"> ({placeCopy.awaitingVerification[lang]})</span>
                      <VerifyMark />
                    </p>
                  </div>
                ) : (
                  <Fact key={f.id} label={f.label[lang]} value={f.value[lang]} />
                ),
              )}
            </div>
          </Block>
        )}

        {data?.source && (
          <Block title={fundsCopy.source[lang]}>
            <RecordCard
              href={routes.record(data.source.id)}
              kind={data.source.kind[lang]}
              title={data.source.title[lang]}
              issuer={data.source.issuer[lang]}
              recordId={data.source.recordId}
              viewLabel={manifestoCopy.viewRecord[lang]}
            />
          </Block>
        )}

        {page.note && <p className="t-caption w-full text-muted-foreground">{page.note[lang]}</p>}

        {page.projectsLink && (
          <Link
            href={page.projectsLink.href}
            className="t-strong text-label focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-label"
          >
            {page.projectsLink.label[lang]}
          </Link>
        )}

        {/* Sample-data notice: the footer's approved wording (EN/ML), shown here because no page renders the footer */}
        <p className="t-caption w-full text-muted-foreground">{site.footer.prototype[lang]}</p>
      </main>
    </>
  );
}
