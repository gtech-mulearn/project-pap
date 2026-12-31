import { useId } from "react";
import { SaveAreaButton } from "@/components/my-area";
import { routes } from "@/lib/routes";
import { t } from "@/lib/i18n";
import { CURRENT_TERMS } from "@/lib/mock-data";
import { InCharge } from "./InCharge";
import { LevelRows } from "./LevelRows";
import { PlaceCrumbs } from "./PlaceCrumbs";
import { PlaceFootnote } from "./PlaceFootnote";
import { PlaceTitle } from "./PlaceTitle";
import { TermPill } from "./TermPill";
import type { WardPageProps } from "./places.types";
import { placeTrail } from "./trail";

/**
 * Desktop and Phone · 10 · Ward (Figma 595:64015, 595:64335; 10a 595:65293): no hero, the ward's chain and who
 * represents it, from the ward member up to the MP.
 */
export function WardPage({ lang, ward }: WardPageProps) {
  const headingId = useId();
  const name = ward.name[lang];

  return (
    <div className="mx-auto box-content max-w-page px-5 pt-6 desk:px-4 desk:pt-14">
      <PlaceCrumbs lang={lang} trail={placeTrail(lang, name, ward.district, ward.parents)} />
      <PlaceTitle lang={lang} eyebrow={ward.header.eyebrow[lang]} title={name} titleAwaiting={ward.nameAwaiting} summary={ward.header.summary[lang]} glyph="elathalam" />
      <TermPill lang={lang} term={t(lang, `term.${CURRENT_TERMS.council}.long`)} className="mt-5" />
      <SaveAreaButton lang={lang} area={{ path: routes.ward(ward.slug), name: ward.pageTitle }} className="mt-4" />
      <InCharge lang={lang} rungs={ward.chain} className="mt-5" />
      <section aria-labelledby={headingId} className="mt-8">
        <div className="flex flex-col gap-1 desk:flex-row desk:items-baseline desk:justify-between">
          <h2 id={headingId} className="text-section-title">
            {ward.peopleTitle[lang]}
          </h2>
          <p className="text-note text-muted-foreground">{t(lang, "placePage.fromWard")}</p>
        </div>
        {ward.twoSeats && <p className="mt-2 max-w-180 text-body text-copy">{t(lang, "placePage.twoSeats")}</p>}
        <LevelRows lang={lang} people={ward.people} className="mt-3" />
      </section>
      <PlaceFootnote lang={lang} changesId={ward.id} />
    </div>
  );
}
