import Link from "next/link";
import { OlaBoard } from "@/components/cards";
import { Glyph } from "@/components/sections/places/Glyph";
import type { GlyphName } from "@/components/sections/places/places.types";
import { RecordShell } from "@/components/sections/records/RecordShell";
import { localePath, t, type Lang, type MessageKey } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** "What it shows": each card's glyph perches on its top edge (placement spec: t-76 for kathakali, t-48 for the rest). */
const SHOWS: { glyph: GlyphName; width: number; height: number; title: MessageKey; body: MessageKey }[] = [
  { glyph: "kathakali", width: 116, height: 116, title: "about.candidate_profiles", body: "about.personal_details_education_assets_and_criminal" },
  { glyph: "sadya", width: 78, height: 47, title: "about.manifestos", body: "about.current_and_past_promises_for_mlas" },
  { glyph: "chenda", width: 78, height: 78, title: "about.projects", body: "about.mla_and_mp_works_by_source" },
  { glyph: "jackfruit", width: 78, height: 84, title: "about.funds_and_debt", body: "about.what_was_allocated_sanctioned_and_borrowed" },
];

const RULES: { glyph: GlyphName; title: MessageKey; body: MessageKey }[] = [
  { glyph: "maveli-welcome", title: "about.same_rules_for_every_party", body: "about.every_representative_gets_the_same_page" },
  { glyph: "mohini2", title: "about.pilot_area", body: "about.ernakulam_lok_sabha_constituency_7_assembly" },
];

/**
 * Figma Desktop · 22 · About (595:113978), ML 595:114851: what the platform shows, where its data comes from, and the
 * pilot area. Static copy from the V6 i18n pack. The frame's "Why this exists ›" pill is left out until 02 Why is built.
 */
export function AboutView({ lang }: { lang: Lang }) {
  return (
    <RecordShell
      lang={lang}
      trail={[{ label: t(lang, "records.home"), href: localePath(lang, "/") }, { label: t(lang, "footer.about") }]}
      eyebrow={t(lang, "about.about")}
      title={t(lang, "common.about_this_platform")}
      glyph="mohini1"
      summary={t(lang, "about.public_records_about_elected_representatives_made")}
    >
      <h2 className="mt-8 text-section-title desk:mt-9">{t(lang, "about.what_it_shows")}</h2>
      <ul className="mt-2 grid gap-3.5 desk:w-4/5 desk:grid-cols-4 desk:items-end">
        {SHOWS.map((card) => {
          const tall = card.glyph === "kathakali";
          return (
            <li
              key={card.glyph}
              className={cn(
                "relative rounded-md border-2 border-border bg-card px-5 pb-5 transition-transform hover:-rotate-1 desk:min-h-46",
                tall ? "mt-19 pt-13.5" : "mt-12 pt-11",
              )}
            >
              <Glyph
                name={card.glyph}
                size={card.width}
                height={card.height}
                className={cn("absolute left-2.5", tall ? "-top-19" : "left-4.5 -top-12")}
              />
              <h3 className="text-section-title">{t(lang, card.title)}</h3>
              <p className="mt-2.5 text-body leading-relaxed text-muted-foreground">{t(lang, card.body)}</p>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 grid gap-3 desk:grid-cols-3 desk:items-start">
        <section className="flex flex-col pb-4 desk:mt-14">
          <OlaBoard />
          <div className="relative -my-1 mx-1 border-2 border-border bg-ola-card py-6 pr-6 pl-11">
            <span aria-hidden="true" className="absolute top-0 bottom-0 left-5.5 border-l-2 border-dashed border-ola-cord" />
            <h3 className="text-lead font-bold">{t(lang, "about.where_the_data_comes_from")}</h3>
            <p className="mt-2 text-body leading-relaxed">{t(lang, "about.only_official_public_records_election_affidavits")}</p>
            <Link href={localePath(lang, routes.data)} className="mt-3 block w-fit text-button underline underline-offset-4">
              {t(lang, "data.title")} <span aria-hidden="true">›</span>
            </Link>
          </div>
          <OlaBoard />
        </section>
        {RULES.map((card) => (
          <section
            key={card.glyph}
            className="relative mt-15 rounded-md border-2 border-border bg-glance px-5 pt-5 pb-8 transition-transform hover:-translate-y-1"
          >
            <Glyph name={card.glyph} size={84} className="absolute -top-15 right-3" />
            <h3 className="text-lead font-bold">{t(lang, card.title)}</h3>
            <p className="mt-2 text-body leading-relaxed">{t(lang, card.body)}</p>
          </section>
        ))}
      </div>
    </RecordShell>
  );
}
