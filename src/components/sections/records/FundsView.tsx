import Link from "next/link";
import { PlaceSection } from "@/components/sections/places/PlaceSection";
import { RipeningCard } from "@/components/sections/places/RipeningCard";
import { pilotLink, placeTrail } from "@/components/sections/places/trail";
import { liveCopy } from "@/data/live-copy";
import { Card } from "@/components/ui";
import { FundTable } from "@/components/ui/FundTable";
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
 * (?year= picks the chip; else the newest) and scheme (?scheme=; else all), its loans outstanding and the source
 * record. Under the bars, each fund's four amounts (#135). With no figures, the "Still ripening" card.
 * shortcut: no "Repaid in" card or lender: GET /loans publishes neither yet.
 */
export function FundsView({ lang, funds, year, scheme }: FundsViewProps) {
  const { place, missing } = funds;
  const name = place.name[lang];
  const title = liveCopy.funds.title[lang];
  const current = funds.years.find((y) => y.key === year) ?? funds.years.at(-1);
  const schemes = [...new Map(current?.bars.map((bar) => [bar.schemeId, bar.fund[lang]]))];
  const picked = schemes.find(([id]) => id === scheme)?.[0];
  const bars = current?.bars.filter((bar) => !picked || bar.schemeId === picked) ?? [];
  const href = (key: string, schemeId?: string) =>
    localePath(lang, `${routes.placeFunds(place.slug)}?year=${key}${schemeId ? `&scheme=${encodeURIComponent(schemeId)}` : ""}`);

  if (!current && !funds.debt) {
    const reasons = [
      missing.funds && `${liveCopy.funds.funds[lang]}: ${missing.funds[lang]}.`,
      missing.loans && `${liveCopy.funds.loans[lang]}: ${missing.loans[lang]}.`,
    ];
    return (
      <Shell {...{ lang, funds, name, title }}>
        <RipeningCard
          lang={lang}
          className="mt-16"
          body={[t(lang, "placePage.notAdded", { what: t(lang, "records.funds.what") }), ...reasons].filter(Boolean).join(" ")}
          link={pilotLink(lang)}
        />
      </Shell>
    );
  }

  return (
    <Shell {...{ lang, funds, name, title }}>
      {funds.years.length > 1 && (
        <Chips
          label={t(lang, "records.funds.years")}
          chips={funds.years.map((y) => ({ text: y.key, href: href(y.key, picked), active: y === current }))}
        />
      )}
      {current && schemes.length > 1 && (
        <Chips
          label={t(lang, "funds.scheme_label")}
          chips={[
            { text: t(lang, "funds.all_schemes"), href: href(current.key), active: !picked },
            ...schemes.map(([id, text]) => ({ text, href: href(current.key, id), active: id === picked })),
          ]}
        />
      )}
      <div className="mt-8 flex flex-col gap-10 desk:mt-10 desk:flex-row desk:items-start desk:gap-6">
        <PlaceSection
          title={current ? t(lang, "records.funds.received", { year: current.key }) : liveCopy.funds.funds[lang]}
          className="flex-1"
        >
          {current ? (
            <>
              <FundBars lang={lang} bars={bars} />
              <ul className="flex flex-col gap-2.5">
                {bars.map((bar) => (
                  <Card key={bar.id} asChild className="gap-1 rounded-sm px-4 py-3.5">
                    <li>
                      <h3 className="text-row-title">{bar.fund[lang]}</h3>
                      <FundTable lang={lang} name={bar.fund[lang]} amounts={bar.amounts} asOf={bar.asOf} missing={missing.funds} />
                    </li>
                  </Card>
                ))}
              </ul>
              <p className="text-note text-muted-foreground">{t(lang, "records.funds.note")}</p>
            </>
          ) : (
            <p className="text-note text-muted-foreground">{(missing.funds ?? liveCopy.notAddedYet)[lang]}</p>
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
              <p className="text-note text-muted-foreground">{(missing.loans ?? liveCopy.notAddedYet)[lang]}</p>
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

function Chips({ label, chips }: { label: string; chips: { text: string; href: string; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="mt-5 flex flex-wrap gap-2">
      {chips.map((chip) => (
        <Link
          key={chip.href}
          href={chip.href}
          aria-current={chip.active ? "page" : undefined}
          className={cn(
            "inline-flex min-h-9.5 items-center rounded-full border-2 border-border px-4 text-chip",
            chip.active ? "bg-foreground text-card" : "bg-card hover:bg-accent",
          )}
        >
          {chip.text}
        </Link>
      ))}
    </nav>
  );
}

function Shell({ lang, funds, name, title, children }: Omit<FundsViewProps, "year" | "scheme"> & { name: string; title: string; children: React.ReactNode }) {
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
