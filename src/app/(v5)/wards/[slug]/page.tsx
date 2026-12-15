import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getLang } from "@/lib/get-lang";
import { routes } from "@/lib/routes";
import { site } from "@/data/site";
import type { Ward } from "@/data/places";
import { loadWard } from "@/lib/api/adapters/places";
import { LEGACY_WARD_SLUGS } from "@/lib/api/slugs";
import { WardView } from "@/components/sections/place/WardView";
import { ApiErrorState } from "@/components/api/ApiErrorState";

type WardPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: WardPageProps): Promise<Metadata> {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const ward = await loadWard(slug).catch(() => null);
  return ward ? { title: `${ward.name[lang]} · ${site.name[lang]}` } : {};
}

/**
 * B – Places → 07 Ward, route /wards/[slug] with slug "<local body slug>-ward-<number>"
 * (e.g. /wards/kalamassery-municipality-ward-12), from the PAP API (ward grid, GET /places/{ward}).
 * The pre-API URL /wards/ward-12 redirects to its ward. Unknown ward → 404; API failure → ApiErrorState.
 */
export default async function WardPage({ params }: WardPageProps) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  if (Object.hasOwn(LEGACY_WARD_SLUGS, slug)) permanentRedirect(routes.ward(LEGACY_WARD_SLUGS[slug]));

  let ward: Ward | null;
  try {
    ward = await loadWard(slug);
  } catch (error) {
    return <ApiErrorState lang={lang} error={error} retryHref={routes.ward(slug)} />;
  }
  if (!ward) notFound();

  return <WardView lang={lang} ward={ward} />;
}
