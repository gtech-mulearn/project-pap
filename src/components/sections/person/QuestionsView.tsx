import type { Lang } from "@/lib/i18n";
import { routes, type QuestionStatus } from "@/lib/routes";
import { placeCopy } from "@/data/places";
import { personCopy, type Person } from "@/data/people";
import type { Crumb } from "@/components/navigation/Breadcrumb";
import { SiteHeader } from "@/components/layout/SiteHeader.v5";
import { Breadcrumb } from "@/components/navigation/Breadcrumb";
import { ChainOfRepresentation } from "@/components/sections/place/ChainOfRepresentation";
import { Block } from "@/components/ui/Block";
import { ListRow } from "@/components/ui/ListRow";
import { TabLinks } from "@/components/ui/TabLinks";

type Activity = NonNullable<Person["activity"]>;

/**
 * C – Candidate profiles → T6 Record list: 22 Niyamasabha questions (route /candidate/[slug]/questions?status=…).
 * Desktop (≥1024): Figma 196:6095 (EN) / 196:6255 (ML) — Main px 160, pt 28, pb 64, gap 32.
 * Phone (<1024):   Figma 196:6415 (EN) / 196:6559 (ML) — Main px 16, pt 16, pb 32, gap 20.
 * Same chain as the person's own page. Tabs are links: All, Answered (?status=answered), Awaiting (?status=awaiting).
 */
export function QuestionsView({
  lang,
  person,
  activity,
  status,
}: {
  lang: Lang;
  person: Person;
  activity: Activity;
  /** Selected filter; undefined = All. */
  status?: QuestionStatus;
}) {
  const page = personCopy.questionsPage;
  const { questionsPage } = activity;
  const trail: Crumb[] = [
    { label: placeCopy.crumbs.kerala, href: routes.browse() },
    { label: placeCopy.crumbs.district, href: routes.browse() },
    ...person.parents.map((p) => ({ label: p.name, href: p.href })),
    { label: person.name, href: routes.person(person.slug) }, // go:08
    { label: page.name },
  ];
  const questions = status ? activity.questions.filter((q) => q.status === status) : activity.questions;
  const tabs: { status?: QuestionStatus; label: string }[] = [
    { label: questionsPage.tabs.all[lang] },
    { status: "answered", label: questionsPage.tabs.answered[lang] },
    { status: "awaiting", label: questionsPage.tabs.awaiting[lang] },
  ];

  return (
    <>
      <SiteHeader lang={lang} variant="page" phoneTitle={page.name[lang]} />
      <ChainOfRepresentation
        label={placeCopy.chainLabel[lang]}
        items={person.chain.map((c) => ({ ...c, label: c.label[lang], name: c.name[lang] }))}
        rowFrom={person.chain.length > 3 ? "wide" : "xl"}
      />
      <Breadcrumb lang={lang} withHome={false} trail={trail} />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-5 overflow-hidden px-4 pt-4 pb-8 desktop:gap-8 desktop:px-40 desktop:pt-7 desktop:pb-16">
        {/* Page title */}
        <div className="flex w-full flex-col items-start gap-2">
          <p className="t-label w-full text-label">{page.name[lang]}</p>
          <h1 className="t-h2 w-full text-ink">{page.title[lang]}</h1>
          <p className="t-body w-full text-body">
            {person.name[lang]} · {questionsPage.intro[lang]}
          </p>
        </div>

        <TabLinks
          label={page.tabsLabel[lang]}
          tabs={tabs.map((t) => ({ label: t.label, href: routes.personQuestions(person.slug, t.status), current: t.status === status }))}
        />

        <Block>
          <div className="flex w-full flex-col items-start gap-3">
            {questions.map((q) => (
              <ListRow key={q.id} href={q.href} icon="doc" label={q.label[lang]} title={q.title[lang]} caption={q.caption[lang]} />
            ))}
          </div>
          <p className="t-caption w-full text-muted-foreground">{questionsPage.note[lang]}</p>
        </Block>
      </main>
    </>
  );
}
