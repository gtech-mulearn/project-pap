import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import { getPerson } from "@/data/people";
import { loadPerson, type LivePerson } from "@/lib/api/adapters/person";
import { isApiPersonId } from "@/lib/api/slugs";
import { PersonView } from "@/components/sections/person/PersonView";
import { LivePersonView } from "@/components/sections/person/LivePersonView";
import { ApiErrorState } from "@/components/api/ApiErrorState";

type PersonPageProps = { params: Promise<{ slug: string }> };

/** Next passes the segment decoded, but a link may still carry "%3A" for the colon of "pap-person:". */
const personKey = (slug: string) => decodeURIComponent(slug);

export async function generateMetadata({ params }: PersonPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const key = personKey(slug);
  if (isApiPersonId(key)) {
    const person = await loadPerson(key).catch(() => null);
    return person ? { title: `${person.name[lang]} · ${site.name[lang]}` } : {};
  }
  const person = getPerson(key);
  return person ? { title: `${person.name[lang]} · ${site.name[lang]}` } : {};
}

/**
 * C – Candidate profiles, route /candidate/[slug].
 * - /candidate/pap-person:… → a person from the PAP API (GET /people/{id}); every place page links here.
 *   People are addressed by API ID because two person records can share a slug.
 * - /candidate/mla, mp, mayor, chairperson, councillor, president → the Figma sample screens (08–12), kept as built,
 *   with their sub-pages (declaration, questions, manifesto, funds), which the API has no data for yet.
 */
export default async function PersonPage({ params }: PersonPageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const key = personKey(slug);

  if (isApiPersonId(key)) {
    let person: LivePerson | null;
    try {
      person = await loadPerson(key);
    } catch (error) {
      return <ApiErrorState lang={lang} error={error} retryHref={routes.person(key)} />;
    }
    if (!person) notFound();
    return <LivePersonView lang={lang} person={person} />;
  }

  const person = getPerson(key);
  if (!person) notFound();
  return <PersonView lang={lang} person={person} />;
}
