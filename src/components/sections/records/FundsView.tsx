import Link from "next/link";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { RipeningCard } from "@/components/sections/places/RipeningCard";
import { pilotLink, placeTrail } from "@/components/sections/places/trail";
import { liveCopy } from "@/data/live-copy";
import { formatPaise } from "@/lib/api/format";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { FundBars } from "./FundBars";
import { RecordShell } from "./RecordShell";
import { SourceCard } from "./SourceCard";
import { StatCards } from "./StatCards";
import type { FundsViewProps } from "./records.types";

/**
 * Desktop and Phone · 20 / 20a Funds and debt (Figma 595:108183, 595:109771): a local body's money by financial year
 * (?year= picks the chip; else the newest), its loans outstanding and the source record. Only published figures are
 * drawn; with none, the "Still ripening" card.
 * shortcut: no "Repaid in" card or lender: GET /loans publishes neither yet.
 */
export function FundsView({ lang, funds, year }: FundsViewProps) {
  const { place } = funds;
  const name = place.name[lang];
  const title = liveCopy.funds.title[lang];
  const current = funds.years.find((y) => y.key === year) ?? funds.years.at(-1);
  const href = (key: string) => localePath(lang, `${routes.placeFunds(place.slug)}?year=${key}`);

  if (!current && !funds.debt) {
    return (
      <Shell {...{ lang, funds, name, title }}>
        <RipeningCard
          lang={lang}
          className="mt-16"
          body={t(lang, "placePage.notAdded", { what: t(lang, "records.funds.what") })}
          link={pilotLink(lang)}
        />
      </Shell>
    );
  }

  return (
    <Shell {...{ lang, funds, name, title }}>
      {funds.years.length > 0 && (
        <nav aria-label={t(lang, "records.funds.years")} className="mt-5 flex flex-wrap gap-2">
          {funds.years.map((y) => (
            <Link
              key={y.key}
              href={href(y.key)}
              aria-current={y === current ? "page" : undefined}
              className={cn(
                "inline-flex h-9.5 items-center rounded-full border-2 border-border px-4 text-chip",
                y === current ? "bg-foreground text-card" : "bg-card hover:bg-accent",
              )}
            >
              {y.key}
            </Link>
          ))}
        </nav>
      )}
      <div className="mt-8 flex flex-col gap-10 desk:mt-10 desk:flex-row desk:items-start desk:gap-6">
        <PlaceSection
          title={current ? t(lang, "records.funds.received", { year: current.key }) : liveCopy.funds.funds[lang]}
          className="flex-1"
        >
          {current ? (
            <>
              <FundBars lang={lang} bars={current.bars} />
              <p className="text-note text-muted-foreground">{t(lang, "records.funds.note")}</p>
            </>
          ) : (
            <p className="text-note text-muted-foreground">{liveCopy.notAddedYet[lang]}</p>
          )}
        </PlaceSection>
        <aside className="flex shrink-0 flex-col gap-8 desk:w-95">
          <PlaceSection title={t(lang, "records.funds.debt")}>
            {funds.debt ? (
              <StatCards
                lang={lang}
                cards={[
                  {
                    id: "loans",
                    label: t(lang, "records.funds.loans"),
                    value: formatPaise(funds.debt.paise, lang),
                    awaitingVerification: funds.debt.awaitingVerification,
                  },
                ]}
              />
            ) : (
              <p className="text-note text-muted-foreground">{liveCopy.notAddedYet[lang]}</p>
            )}
          </PlaceSection>
          {funds.sources.length > 0 && (
            <PlaceSection title={t(lang, "records.source")}>
              {funds.sources.map((record) => (
                <SourceCard key={record.id} lang={lang} record={record} />
              ))}
            </PlaceSection>
          )}
        </aside>
      </div>
    </Shell>
  );
}

function Shell({ lang, funds, name, title, children }: Omit<FundsViewProps, "year"> & { name: string; title: string; children: React.ReactNode }) {
  const { place } = funds;
  return (
    <RecordShell
      lang={lang}
      trail={placeTrail(lang, title, [...(place.parent ? [place.parent] : []), { name: place.name, href: routes.place(place.slug) }])}
      chain={place.chain}
      eyebrow={title}
      title={title}
      summary={t(lang, "records.funds.summary", { name })}
    >
      {children}
    </RecordShell>
  );
}
