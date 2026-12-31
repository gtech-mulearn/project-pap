import { liveCopy } from "@/data/live-copy";
import { placeCopy } from "@/data/places";
import { SaveAreaButton } from "@/components/my-area";
import { localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { v6Href } from "@/lib/district";
import { FundsCards } from "./FundsCards";
import { InCharge } from "./InCharge";
import { MiniHero } from "./MiniHero";
import { PersonRow } from "./PersonRow";
import { PlaceCrumbs } from "./PlaceCrumbs";
import { PlaceFootnote } from "./PlaceFootnote";
import { PlaceSection } from "@/components/cards/PlaceSection";
import { PlaceTitle } from "./PlaceTitle";
import { RipeningCard } from "./RipeningCard";
import { TermPill } from "./TermPill";
import { WardGrid } from "./WardGrid";
import type { LocalBodyPageProps } from "./places.types";
import { districtLink, heroArt, isNotAdded, placeTrail, termMenu } from "./trail";

/**
 * Desktop and Phone · 07 Municipality, 08 Corporation and 09 Panchayat (Figma 595:59875, 595:56643, 595:61565 and
 * their phone frames): the boxed hero, the chain, the wards, who heads the body and its funds and debt.
 * 08 puts the funds in the main column and the head in the aside. Sections whose records are not loaded yet show
 * the "Still ripening" card, as on 12 (Eloor, 595:67839).
 */
export function LocalBodyPage({ lang, kind, place }: LocalBodyPageProps) {
  const name = place.name[lang];
  const corporation = kind === "corporation";
  const head = place.people[0];
  const funds = place.funds.rows.filter((row) => !isNotAdded(row.value, liveCopy.notAddedYet));

  const fundsBlock = (
    <PlaceSection
      title={place.funds.title[lang]}
      more={{ label: t(lang, "placePage.fundsLink"), href: localePath(lang, routes.placeFunds(place.slug)) }}
      className={corporation ? undefined : "mt-4"}
    >
      {funds.length > 0 ? (
        <>
          <FundsCards lang={lang} rows={funds} className="mt-8" />
          <p className="text-note text-muted-foreground">{t(lang, "placePage.fundsNote")}</p>
        </>
      ) : (
        <RipeningCard lang={lang} body={t(lang, "placePage.notAdded", { what: place.funds.title[lang] })} link={districtLink(lang, place.district)} />
      )}
    </PlaceSection>
  );

  const wards = place.wards ? (
    <PlaceSection id={placeCopy.wardsAnchor} title={place.wards.title[lang]}>
      <WardGrid
        avatar={kind === "panchayat" ? "WM" : "WC"}
        searchLabel={t(lang, "placePage.wardSearch")}
        placeholder={t(lang, "search.label")}
        noMatch={t(lang, "placePage.wardNoMatch")}
        tiles={place.wards.rows.map((row) => ({
          number: Number(row.href.match(/-ward-(\d+)$/)?.[1] ?? 0),
          label: row.title[lang],
          caption: row.caption[lang],
          href: v6Href(lang, row.href),
        }))}
      />
    </PlaceSection>
  ) : (
    <RipeningCard lang={lang} body={t(lang, "placePage.notAdded", { what: liveCopy.wards[lang] })} link={districtLink(lang, place.district)} />
  );

  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-12">
      <MiniHero lang={lang} art={heroArt(place.district)} />
      <PlaceCrumbs lang={lang} trail={placeTrail(lang, name, place.district, place.parent ? [place.parent] : [])} className="mt-4.75" />
      <PlaceTitle lang={lang} eyebrow={place.header.eyebrow[lang]} title={name} titleAwaiting={place.nameAwaiting} summary={place.header.summary[lang]}>
        {lang === "ml" && place.nameMlMissing && <p className="mt-2 text-note text-copy">{t(lang, "placePage.nameMlNotAdded")}</p>}
      </PlaceTitle>
      <TermPill lang={lang} {...termMenu(lang, "council", place.slug, null).pill} className="mt-5" />
      <SaveAreaButton lang={lang} area={{ path: routes.place(place.slug), name: place.name }} className="mt-4" />
      <InCharge lang={lang} rungs={place.chain} className="mt-5" />
      <div className="mt-8 flex flex-col gap-6 desk:mt-6 desk:flex-row desk:items-start desk:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-10 desk:pt-6">
          {corporation && fundsBlock}
          {wards}
        </div>
        <aside className="shrink-0 desk:w-95">
          <PlaceSection tone="panel" title={place.peopleTitle[lang]}>
            {head ? (
              <PersonRow lang={lang} person={head} />
            ) : (
              <p className="text-note text-muted-foreground">{liveCopy.notAddedYet[lang]}</p>
            )}
            {!corporation && fundsBlock}
          </PlaceSection>
        </aside>
      </div>
      <PlaceFootnote lang={lang} changesId={place.id} />
    </div>
  );
}
