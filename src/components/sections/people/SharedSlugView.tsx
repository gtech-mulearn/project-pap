import { OfficeRow } from "@/components/rows";
import { localePath, t, type Lang } from "@/lib/i18n";
import type { SharedSlugPerson } from "@/lib/person/shared-slug";

/**
 * "Which person?": the page of a person address that several people share (/member/seena). It names each of them, with
 * their office and place, and links to their own page by API ID, instead of a 404 or someone else's page (#42).
 */
export function SharedSlugView({ lang, people }: { lang: Lang; people: SharedSlugPerson[] }) {
  return (
    <section aria-labelledby="which-person" className="mx-auto box-content max-w-page px-5 pt-8 desk:px-4 desk:pt-12">
      <h1 id="which-person" className="text-section-heading">
        {t(lang, "person.shared_slug_title")}
      </h1>
      <p className="mt-2 text-note text-muted-foreground">{t(lang, "person.shared_slug_lead", { count: people.length })}</p>
      <ul className="mt-4 flex flex-col gap-2.5">
        {people.map((person) => (
          <li key={person.id}>
            <OfficeRow media={null} title={person.name[lang]} meta={person.office[lang]} href={localePath(lang, person.href)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
