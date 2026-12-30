import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { DeclarationView } from "@/components/sections/records";
import { loadDeclaration, loadPerson } from "@/lib/api";
import { pageAsOf } from "@/lib/api/as-of";
import { ApiError } from "@/lib/api/client";
import { isApiPersonId } from "@/lib/api/slugs";
import { isLang, localePath, t } from "@/lib/i18n";
import { findDeclaration } from "@/lib/known-pages";
import { describe, pageMeta } from "@/lib/page-meta";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/candidate/[slug]/declaration">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const person = isApiPersonId(decodeURIComponent(slug)) ? await loadPerson(decodeURIComponent(slug)).catch(() => null) : null;
  return person ? pageMeta({ lang, path: routes.personDeclaration(decodeURIComponent(slug)), title: describe(t(lang, "records.declaration.title"), person.name[lang]), description: t(lang, "records.declaration.summary", { name: person.name[lang] }), photo: person.photo }) : {};
}

/**
 * 16 Full declaration, route /candidate/[pap-person:…]/declaration: the person (GET /people/{id}) and their latest
 * affidavit (v1.2 GET /affidavits). The middleware sends a slug to its person's ID address (#61); one reaches this page
 * only when the API was too slow for the middleware, so it is looked up again here, with the API's full time.
 */
export default async function DeclarationPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const id = decodeURIComponent(slug);
  if (!isLang(lang)) notFound();

  let entry: Awaited<ReturnType<typeof loadDeclaration>> = null;
  let address: string | null = null;
  try {
    if (isApiPersonId(id)) entry = await loadDeclaration(id);
    else address = await findDeclaration(id);
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.personDeclaration(id))} />;
  }
  // Outside the try: redirect() throws Next's redirect signal.
  if (address) redirect(localePath(lang, address));
  if (!entry) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <DeclarationView lang={lang} person={entry.person} declaration={entry.declaration} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
