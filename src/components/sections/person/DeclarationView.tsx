import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { placeCopy } from "@/data/places";
import { personCopy, type Person } from "@/data/people";
import type { Crumb } from "@/components/navigation/Breadcrumb";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { DeclarationTile } from "@/components/ui/DeclarationTile";
import { Fact } from "@/components/ui/Fact";
import { ListRow } from "@/components/ui/ListRow";

type Declaration = NonNullable<Person["declaration"]>;

/** Wrapping row of facts: gap 12 × 24 on desktop, 12 × 16 on phone (same as the Profile block's facts). */
function Facts({ lang, facts }: { lang: Lang; facts: Declaration["personal"] }) {
  return (
    <div className="flex w-full flex-wrap content-start items-start gap-x-4 gap-y-3 desktop:gap-x-6">
      {facts.map((f) => (
        <Fact key={f.id} label={f.label[lang]} value={f.value[lang]} />
      ))}
    </div>
  );
}

/**
 * C – Candidate profiles → T7 Record detail: 13 Full declaration (route /candidate/[slug]/declaration).
 * Desktop (≥1024): Figma 194:10779 (EN) / 194:11018 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 194:10908 (EN) / 194:11147 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * Same chain as the person's own page; the breadcrumb ends "[Person] › Full declaration".
 */
export function DeclarationView({ lang, person, declaration }: { lang: Lang; person: Person; declaration: Declaration }) {
  const page = personCopy.declarationPage;
  const trail: Crumb[] = [
    { label: placeCopy.crumbs.kerala, href: routes.browse() },
    { label: placeCopy.crumbs.district, href: routes.browse() },
    ...person.parents.map((p) => ({ label: p.name, href: p.href })),
    { label: person.name, href: routes.person(person.slug) }, // go:08
    { label: page.title },
  ];
  const { criminalCases } = declaration;

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={page.title[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={person.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
        rowFrom={person.chain.length > 3 ? "wide" : "xl"}
      />
      <Breadcrumb lang={lang} withHome={false} trail={trail} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{page.eyebrow[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{page.title[lang]}</h1>
          <p className="t-body w-full text-body">
            {person.name[lang]} · {declaration.intro[lang]}
          </p>
        </div>

        <Block title={page.personalDetails[lang]}>
          <Facts lang={lang} facts={declaration.personal} />
        </Block>

        <Block title={page.education[lang]}>
          <DeclarationTile
            label={declaration.education.label[lang]}
            value={declaration.education.value[lang]}
            caption={declaration.education.caption[lang]}
            className="w-full"
          />
        </Block>

        <Block title={personCopy.declarationPage.assetsTitle[lang]}>
          <Facts lang={lang} facts={declaration.assets.facts} />
          <p className="t-caption w-full text-muted-foreground">{declaration.assets.note[lang]}</p>
        </Block>

        <Block title={personCopy.declarationPage.criminalCasesTitle[lang]}>
          <div className="flex w-full flex-col items-start gap-3">
            {criminalCases.rows.map((r) => (
              <ListRow key={r.id} href={r.href} icon="scale" label={r.label[lang]} title={r.title[lang]} caption={r.caption[lang]} />
            ))}
          </div>
          <p className="t-caption w-full text-muted-foreground">{criminalCases.note[lang]}</p>
        </Block>
      </main>
    </>
  );
}
