import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { placeCopy } from "@/data/places";
import { personCopy, type Person } from "@/data/people";
import type { Crumb } from "@/components/navigation/Breadcrumb";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { StatTile } from "@/components/ui/StatTile";
import { PersonHero } from "@/components/sections/person/PersonHero";
import { ProfileBlock } from "@/components/sections/person/ProfileBlock";
import { ActivityBlock } from "@/components/sections/person/ActivityBlock";

/**
 * C – Candidate profiles → T5 Person (08 MLA, 09 MP, 10 Mayor, 11 Chairperson, 12 Ward councillor).
 * Desktop (≥1024): Figma 08 194:5121 (EN) / 194:5390 (ML); 09 194:8815 / 194:9078; 10 194:9341 / 194:9610;
 *                  11 194:9879 / 194:10088; 12 194:10297 / 194:10538 — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 08 194:5265 (EN) / 194:5534 (ML); 09 194:8956 / 194:9219; 10 194:9485 / 194:9754;
 *                  11 194:9993 / 194:10202; 12 194:10427 / 194:10668 — Main px 16, pt 16, pb 32, gap 20.
 * Slots without data are not rendered (Developer guide): records row, role note, activity.
 */
export function PersonView({ lang, person }: { lang: Lang; person: Person }) {
  const trail: Crumb[] = [
    { label: placeCopy.crumbs.kerala, href: routes.browse() },
    { label: placeCopy.crumbs.district, href: routes.browse() },
    ...person.parents.map((p) => ({ label: p.name, href: p.href })),
    { label: person.name },
  ];

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={person.name[lang]} />
      {/* Up to three pills: one row from 1280 (as 04). Four pills (11, 12): one row from 1440, as on 05 and 07 */}
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={person.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
        rowFrom={person.chain.length > 3 ? "wide" : "xl"}
      />
      {/* Figma: Kerala and Ernakulam open 03 (go:03); then the place pages above this person (go:04, go:05, go:06, go:07) */}
      <Breadcrumb lang={lang} withHome={false} trail={trail} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        <PersonHero
          lang={lang}
          initials={person.initials}
          party={person.party}
          eyebrow={person.eyebrow[lang]}
          name={person.name[lang]}
          role={person.role[lang]}
          term={person.term[lang]}
          contact={[
            { label: personCopy.contact.mobile[lang], value: person.contact.mobile[lang] },
            { label: personCopy.contact.email[lang], value: person.contact.email[lang] },
          ]}
          contactNote={person.contact.note[lang]}
        />

        {/* Slot · Four records — top-aligned, uneven heights as in Figma.
            Phone: two per row (173 px in the 390 frame). Desktop ≥1280: one row. 1024–1279 (no frame): 2 × 2, as on 03. */}
        {person.records && (
          <div className="flex w-full flex-wrap content-start items-start gap-3 xl:flex-nowrap">
            {person.records.map((r) => (
              <StatTile
                key={r.id}
                href={r.href}
                icon={r.icon}
                label={r.label[lang]}
                value={r.value[lang]}
                caption={r.caption[lang]}
                className="w-[calc(50%-6px)] shrink-0 xl:w-auto xl:min-w-px xl:flex-1 xl:shrink"
              />
            ))}
          </div>
        )}

        {/* Slot · Role note — one caption line in the Main flow (same 32 / 20 px gaps) */}
        {person.roleNote && <p className="t-caption w-full text-muted-foreground">{person.roleNote[lang]}</p>}

        <ProfileBlock lang={lang} person={person} />

        {person.activity && <ActivityBlock lang={lang} activity={person.activity} />}
      </main>
    </>
  );
}
