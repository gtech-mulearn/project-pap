import { DISTRICTS } from "@/data/districts";
import { pageAlternates, siteUrl } from "@/lib/alternates";
import { personHref } from "@/lib/api/adapters/common";
import { listAllWorks, listContests, listManifestos, listParties, listPeople, listPlaces, listPromises } from "@/lib/api/services";
import { isSourceHash, placeSlug, wardSlug } from "@/lib/api/slugs";
import { routes } from "@/lib/routes";
import type { SitemapPart } from "@/lib/sitemap-parts";

/**
 * The addresses in each part of the sitemap. The long lists are read one after another: a Worker sends 6 requests at a
 * time, and the API client's 10 seconds also run for a request that waits its turn (#231).
 */
const PATHS: Record<SitemapPart, () => Promise<string[]>> = {
  places: async () => {
    const [seats, lokSabha, bodies, parties, contests] = await placeLists();
    const wards = await listPlaces("ward");
    const bodySlugs = new Map(bodies.map((body) => [body.id, body.slug]));
    return [
      routes.home,
      "/about",
      routes.browse(),
      routes.data,
      routes.changes(),
      routes.contributions(),
      routes.results(),
      ...DISTRICTS.map(({ slug }) => `/district/${slug}`),
      ...[...seats, ...lokSabha, ...bodies].map((place) => routes.place(placeSlug(place))),
      ...bodies.map((body) => routes.placeFunds(body.slug)),
      ...wards.flatMap(({ id, local_body }) => {
        const body = local_body && bodySlugs.get(local_body.id);
        const slug = body && wardSlug(body, id);
        return slug ? [routes.ward(slug)] : [];
      }),
      ...parties.map(({ slug }) => routes.party(slug)),
      ...contests.map(({ id }) => routes.result(id)),
    ];
  },
  people: async () => {
    const people = await peopleInOffice();
    const holders = [...new Map(people.toReversed().map((row) => [row.person.id, row])).values()].reverse();
    const slugs = holders.map((row) => row.person.slug);
    const shared = new Set(slugs.filter((slug, i): slug is string => !!slug && slugs.indexOf(slug) !== i));
    return holders.map((row) => personHref(row.person, row, shared));
  },
  projects: async () => (await listAllWorks()).map(({ id }) => routes.project(id)),
  promises: async () => (await listPromises(undefined)).map(({ id }) => routes.promiseById(id)),
  // shortcut: only the sources these lists cite, as the API has no list of its sources; read that list once it exists.
  // A promise's source is its manifesto's.
  sources: async () => {
    const hashes = new Set<string>();
    addSources(await placeLists(), hashes);
    addSources(await listManifestos(undefined), hashes);
    addSources(await listPlaces("ward"), hashes);
    addSources(await peopleInOffice(), hashes);
    addSources(await listAllWorks(), hashes);
    return [...hashes].map(routes.record);
  },
};

const placeLists = () =>
  Promise.all([listPlaces("assembly_constituency"), listPlaces("lok_sabha_constituency"), listPlaces("local_body"), listParties(), listContests()]);

/** In the order a person page picks its office: a head who is also a ward member is listed as head. */
async function peopleInOffice() {
  const seats = await Promise.all([listPeople("mla"), listPeople("mp"), listPeople("local_body_head")]);
  return [...seats.flat(), ...(await listPeople("ward_member"))];
}

/** Adds every source cited in `value`: a fact's `source` is a hash, a manifesto's a card with the hash as its `id`. */
function addSources(value: unknown, hashes: Set<string>) {
  if (typeof value !== "object" || value === null) return;
  for (const [key, child] of Object.entries(value)) {
    const hash = key === "source" ? (typeof child === "string" ? child : child?.id) : undefined;
    if (typeof hash === "string" && isSourceHash(hash)) hashes.add(hash);
    addSources(child, hashes);
  }
}

const escaped = (url: string) => url.replaceAll("&", "&amp;");

/** One part as XML, every page in English with its other-language addresses. Throws when the API fails: never a short list. */
export async function buildSitemapPart(part: SitemapPart): Promise<string> {
  const urls = (await PATHS[part]()).map((path) => {
    const languages = Object.entries(pageAlternates("en", path)!.languages as Record<string, string>);
    const links = languages.map(([lang, url]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${escaped(url)}"/>`);
    return `<url><loc>${escaped(siteUrl(path))}</loc>${links.join("")}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
}
