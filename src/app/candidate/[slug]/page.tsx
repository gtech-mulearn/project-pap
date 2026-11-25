import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import { getPerson } from "@/data/people";
import { PersonView } from "@/components/sections/person/PersonView";

type PersonPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PersonPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const person = getPerson(slug);
  return person ? { title: `${person.name[lang]} · ${site.name[lang]}` } : {};
}

/**
 * C – Candidate profiles, route /candidate/[slug] (already linked from 01, 02, 03, 04–07, …).
 * The MLA (08), MP (09), Mayor (10), Chairperson (11) and Ward councillor (12) samples have data; other people return 404.
 */
export default async function PersonPage({ params }: PersonPageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const person = getPerson(slug);
  if (!person) notFound();

  return <PersonView lang={lang} person={person} />;
}
