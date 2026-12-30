import type { MetadataRoute } from "next";
import { DISTRICTS } from "@/data/districts";
import { pageAlternates, siteUrl } from "@/lib/alternates";
import { personHref } from "@/lib/api/adapters/common";
import { listParties, listPeople, listPlaces } from "@/lib/api/services";
import { placeSlug, wardSlug } from "@/lib/api/slugs";
import { routes } from "@/lib/routes";

/** Reads the API and PAP_SITE_URL when asked, not when built. */
export const dynamic = "force-dynamic";

/**
 * Every district, place, ward, party and person in office, in English with its Malayalam address. An API failure is a
 * 500, which crawlers retry, never a short list.
 * shortcut: no projects, promises or sources (they are linked from these pages; ~3,400 more rows per request would strain
 * the Worker's CPU limit, #46); split the sitemap when they must be listed.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [seats, lokSabha, bodies, wards, parties, ...people] = await Promise.all([
    listPlaces("assembly_constituency"),
    listPlaces("lok_sabha_constituency"),
    listPlaces("local_body"),
    listPlaces("ward"),
    listParties(),
    // In the order a person page picks its office: a head who is also a ward member is listed as head.
    listPeople("mla"),
    listPeople("mp"),
    listPeople("local_body_head"),
    listPeople("ward_member"),
  ]);
  const bodySlugs = new Map(bodies.map((body) => [body.id, body.slug]));
  const holders = [...new Map(people.flat().reverse().map((row) => [row.person.id, row])).values()].reverse();
  const slugs = holders.map((row) => row.person.slug);
  const shared = new Set(slugs.filter((slug, i): slug is string => !!slug && slugs.indexOf(slug) !== i));

  const paths = [
    routes.home,
    "/about",
    routes.browse(),
    routes.data,
    routes.changes(),
    routes.contributions(),
    routes.results(),
    ...DISTRICTS.map(({ slug }) => `/district/${slug}`),
    ...[...seats, ...lokSabha, ...bodies].map((place) => routes.place(placeSlug(place))),
    ...wards.flatMap(({ id, local_body }) => {
      const body = local_body && bodySlugs.get(local_body.id);
      const slug = body && wardSlug(body, id);
      return slug ? [routes.ward(slug)] : [];
    }),
    ...parties.map(({ slug }) => routes.party(slug)),
    ...holders.map((row) => personHref(row.person, row, shared)),
  ];
  return paths.map((path) => ({ url: siteUrl(path), alternates: { languages: pageAlternates("en", path)!.languages as Record<string, string> } }));
}
