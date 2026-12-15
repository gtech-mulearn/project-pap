import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import type { QuestionStatus } from "@/lib/routes";
import { site } from "@/data/site";
import { getPerson, personCopy } from "@/data/people";
import { QuestionsView } from "@/components/sections/person/QuestionsView";

type QuestionsPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string | string[] }>;
};

/** ?status=answered | awaiting filters the list; anything else (or no value) shows all. */
function toStatus(value: string | string[] | undefined): QuestionStatus | undefined {
  return value === "answered" || value === "awaiting" ? value : undefined;
}

export async function generateMetadata({ params }: QuestionsPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  return getPerson(slug)?.activity ? { title: `${personCopy.questionsPage.title[lang]} · ${site.name[lang]}` } : {};
}

/**
 * C – Candidate profiles → 22 Niyamasabha questions, route /candidate/[slug]/questions (linked from 08's Niyamasabha block).
 * Only the MLA (/candidate/mla/questions) has Niyamasabha activity; other people return 404.
 */
export default async function QuestionsPage({ params, searchParams }: QuestionsPageProps) {
  const [{ slug }, { status }, lang] = await Promise.all([params, searchParams, getLang()]);
  const person = getPerson(slug);
  if (!person?.activity) notFound();

  return <QuestionsView lang={lang} person={person} activity={person.activity} status={toStatus(status)} />;
}
