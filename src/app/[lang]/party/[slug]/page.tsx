import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsOf } from "@/components/layout";
import { PlaceError } from "@/components/sections/places";
import { PartyView } from "@/components/sections/records/PartyView";
import { pageAsOf } from "@/lib/api/as-of";
import { pick } from "@/lib/api/format";
import { isLang, localePath, t } from "@/lib/i18n";
import { describe, pageMeta } from "@/lib/page-meta";
import { loadPartyPage, type PartyPage } from "@/lib/party/page";
import { routes } from "@/lib/routes";

type Params = PageProps<"/[lang]/party/[slug]">["params"];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang)) return {};
  const party = await loadPartyPage(slug).catch(() => null);
  if (!party) return {};
  const name = pick(party.name, lang) ?? party.short;
  return pageMeta({ lang, path: routes.party(slug), title: name, description: describe(name, t(lang, "meta.party")) });
}

/** Party or front page, route /party/[slug] (the slug GET /parties gives), from GET /parties/{id}. */
export default async function PartyRoute({ params }: { params: Params }) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();

  let party: PartyPage | null;
  try {
    party = await loadPartyPage(slug);
  } catch (error) {
    return <PlaceError lang={lang} error={error} retryHref={localePath(lang, routes.party(slug))} />;
  }
  if (!party) notFound();

  return (
    <main id="main" tabIndex={-1} className="flex-1 pb-8 desk:pb-12">
      <PartyView lang={lang} party={party} />
      <AsOf lang={lang} date={pageAsOf()} />
    </main>
  );
}
