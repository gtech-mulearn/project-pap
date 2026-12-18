import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceError } from "@/components/sections/places";
import { DeclarationView } from "@/components/sections/records";
import { loadDeclaration, loadPerson } from "@/lib/api";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath, t } from "@/lib/i18n";
import { routes } from "@/lib/routes";

type Params = Promise<{ lang: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const person = isApiPersonId(decodeURIComponent(slug)) ? await loadPerson(decodeURIComponent(slug)).catch(() => null) : null;
  return person ? { title: `${t(lang, "records.declaration.title")} · ${person.name[lang]} · ${t(lang, "site.name")}` } : {};
}

/**
 * 16 Full declaration, route /candidate/[pap-person:…]/declaration: the person (GET /people/{id}) and their latest
 * affidavit (v1.2 GET /affidavits). The middleware sends the
 * Figma sample people (/candidate/mla/declaration) to their v5 page; any other ID here is a 404.
 */
export default async function DeclarationPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const id = decodeURIComponent(slug);
  if (!isLang(lang) || !isApiPersonId(id)) notFound();

  let entry: Awaited<ReturnType<typeof loadDeclaration>>;
  try {
    entry = await loadDeclaration(id);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.personDeclaration(id))} />;
  }
  if (!entry) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <DeclarationView lang={lang} person={entry.person} declaration={entry.declaration} />
    </main>
  );
}
