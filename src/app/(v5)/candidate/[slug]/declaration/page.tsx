import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { site } from "@/data/site";
import { getPerson, personCopy } from "@/data/people";
import { DeclarationView } from "@/components/sections/person/DeclarationView";

type DeclarationPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: DeclarationPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  return getPerson(slug)?.declaration ? { title: `${personCopy.declarationPage.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * C – Candidate profiles → 13 Full declaration, route /candidate/[slug]/declaration (linked from 08–12 "Full declaration ›").
 * Only the MLA (/candidate/mla/declaration) has a declaration in Figma; other people return 404 until one exists.
 */
export default async function DeclarationPage({ params }: DeclarationPageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const person = getPerson(slug);
  if (!person?.declaration) notFound();

  return <DeclarationView lang={lang} person={person} declaration={person.declaration} />;
}
