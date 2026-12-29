import { NextResponse, type NextRequest } from "next/server";
import { declarationAddress, isKnownParty, isKnownPerson, isKnownPlace, isKnownPromise, isKnownSource, isKnownWard } from "@/lib/known-pages";
import { PILOT_DISTRICT } from "@/components/sections/places/trail";
import { DISTRICTS } from "@/data/districts";
import { LANG_COOKIE, LANG_HEADER, localePath, type Lang } from "@/lib/i18n";

// v6 serves /mla/[slug] and /mp/[slug] with their tabs. The old /candidate/[slug] address and its v6 tabs still reach
// v6, which redirects them there, and so does /candidate/[API id] (CandidateView for anyone with no office page);
// a person's other /candidate/ sub-pages are still v5.
const V5_ROUTES_ALL = /^\/(places|projects|source|wards)(\/|$)|^\/candidate\/[^/]+\/(?!(position|manifesto|projects|funds|sources|questions|declaration)\/?$)./;

/**
 * V6 Records pages (src/app/[lang]) under the old URLs, for API records: an API ID has a colon (pap-person:…), a
 * source a 12-character hash, and every local body's funds page is read from the API. The Figma sample records
 * (/candidate/mla/manifesto/piped-drinking-water, /projects/drinking-water-pipeline-phase-1, /source/kwa-alv-wo-2026-88) stay on v5.
 */
const API_ID = String.raw`[^/]*(?::|%3A)[^/]*`;
const V6_RECORDS = new RegExp(
  String.raw`^\/(candidate\/${API_ID}\/(declaration|manifesto(\/[^/]+)?)|projects\/${API_ID}|places\/[^/]+\/funds|source\/[0-9a-f]{12})\/?$`,
  "i",
);

/** `npm run dev` only: the Figma sample promises and projects that preview the V6 pages (data/records-preview.ts). */
const DEV_PREVIEWS =
  process.env.NODE_ENV === "development"
    ? /^\/(candidate\/mla\/manifesto(\/(piped-drinking-water|clean-up-periyar-at-eloor))?|projects\/(drinking-water-pipeline-phase-1|four-lane-hmt-edappally-road))\/?$/
    : null;

/** An old (v5) page: the v5 sections, less the V6 record pages. */
export const V5_ROUTES = {
  test: (pathname: string) =>
    V5_ROUTES_ALL.test(pathname) && !V6_RECORDS.test(pathname) && !DEV_PREVIEWS?.test(pathname),
};

/** A v5 place or ward page's v6 address (/places/x → /place/x, /wards/x → /ward/x), or null. */
const OLD_PLACE = /^\/(places|wards)\/([^/]+)\/?$/;
export function v6PlacePath(pathname: string): string | null {
  const match = pathname.match(OLD_PLACE);
  return match ? `/${match[1] === "places" ? "place" : "ward"}/${match[2]}` : null;
}

/**
 * Where an old (v5) page now lives on v6: a place's projects list on its holder's Projects tab (via the place page),
 * the projects list on the pilot district, and the Figma sample pages (no v6 twin) on Home.
 */
export function v6Replacement(pathname: string, search: URLSearchParams): string {
  const place = search.get("place");
  if (/^\/projects\/?$/.test(pathname) && place) return `/place/${encodeURIComponent(place)}`;
  if (/^\/projects\/?$/.test(pathname)) return `/district/${PILOT_DISTRICT}`;
  return "/";
}

/**
 * /district/[slug] for a slug that is not one of the 14 districts. Next answers it from /[lang]/[office]/[slug] once the
 * district route (dynamicParams = false) declines it, and that page's notFound() comes after [lang]/loading.tsx has
 * streamed a 200, so the middleware sends it to the global 404 first.
 */
export function isUnknownDistrict(pathname: string): boolean {
  const slug = pathname.match(/^(?:\/(?:en|ml))?\/district\/([^/]+)\/?$/)?.[1];
  return slug !== undefined && !DISTRICTS.some((district) => district.slug === slug);
}

const PAGE_KEY =
  /^(?:\/(?:en|ml))?\/(?:(mla|mp|mayor|chairperson|president|councillor|member)\/([^/]+)(?:\/[^/]+)?|(place|ward|party|promise)\/([^/]+)|(source)\/([0-9a-fA-F]{12}))\/?$/;

/**
 * A page whose record the middleware checks before rendering: a person (/mla/[slug] and its tabs, /mp/…, /councillor/…),
 * a place (/place/[slug]), a ward (/ward/[slug]), a party (/party/[slug]), a promise (/promise/[id]) or a source (/source/[hash12]), with its slug decoded (an API ID key arrives as pap-person%3A…).
 */
export function recordPageKey(pathname: string): { kind: "person" | "place" | "ward" | "party" | "promise" | "source"; key: string } | null {
  const m = pathname.match(PAGE_KEY);
  if (!m) return null;
  if (m[5]) return { kind: "source", key: m[6].toLowerCase() };
  return { kind: m[1] ? "person" : (m[3] as "place" | "ward" | "party" | "promise"), key: decoded(m[2] ?? m[4]) };
}

function decoded(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // a stray "%": keep the slug as written; it will not match a record
  }
}

/** The slug of /candidate/[slug]/declaration, in either language; null for an API ID (it has a colon), the page's own address. */
function declarationSlug(pathname: string): string | null {
  const slug = decoded(pathname.match(/^(?:\/(?:en|ml))?\/candidate\/([^/]+)\/declaration\/?$/)?.[1] ?? "");
  return slug && !slug.includes(":") ? slug : null;
}

const isKnown = { person: isKnownPerson, place: isKnownPlace, ward: isKnownWard, party: isKnownParty, promise: isKnownPromise, source: isKnownSource };

/**
 * Serve the site's 404 (global-not-found.tsx) with status 404. The rewrite goes to an address no route matches; Next's
 * own /_not-found gives the status too, but renders its plain built-in page instead of ours.
 */
function notFoundPage(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/en/page-not-found";
  return withLang(request, NextResponse.rewrite(url, { request: { headers: langHeaders(request) } }), addressLang(request.nextUrl.pathname));
}

/** The address's language: Malayalam under /ml, English everywhere else (the bare path is English). */
export function addressLang(pathname: string): Lang {
  return /^\/ml(?=\/|$)/.test(pathname) ? "ml" : "en";
}

/** The request's headers plus LANG_HEADER, so getLang() (the 404 pages, the loading screen) follows the address. */
function langHeaders(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(LANG_HEADER, addressLang(request.nextUrl.pathname));
  return headers;
}

/**
 * The old (v5) pages read the language from the cookie, so every v6 page writes the language it shows. Only when it
 * changes: a cookie written on a Server Action's answer makes Next re-render the page, which reset the Manifesto
 * tab's "Show more" list to its first page.
 * Prefetches run this too: a prefetched link to the other language flips the cookie, so such links need prefetch={false} (#55).
 */
function withLang(request: NextRequest, response: NextResponse, lang: Lang) {
  if (request.cookies.get(LANG_COOKIE)?.value !== lang) {
    response.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  }
  return response;
}

/** English is served at the bare path: "/" and "/why" render the /en pages. Malayalam lives under /ml. */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Every place and ward has a v6 page: send the old address there, in the reader's language.
  const moved = v6PlacePath(pathname);
  if (moved) {
    const url = request.nextUrl.clone();
    url.pathname = request.cookies.get(LANG_COOKIE)?.value === "ml" ? `/ml${moved}` : moved;
    return NextResponse.redirect(url);
  }
  // A declaration by slug: to the person's ID address, or 404. The API not answering (null): the page tries, and says so.
  const slug = declarationSlug(pathname);
  if (slug) {
    const address = await declarationAddress(slug);
    if (address === false) return notFoundPage(request);
    if (address) {
      const url = new URL(localePath(addressLang(pathname), address), request.url);
      url.search ||= request.nextUrl.search;
      return NextResponse.redirect(url);
    }
  }
  // Every page is on v6 now: send what is left of v5 to its v6 replacement.
  if (V5_ROUTES.test(pathname)) {
    const url = request.nextUrl.clone();
    const to = v6Replacement(pathname, url.searchParams);
    url.pathname = request.cookies.get(LANG_COOKIE)?.value === "ml" ? (to === "/" ? "/ml" : `/ml${to}`) : to;
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (isUnknownDistrict(pathname)) return notFoundPage(request);
  // A person, place, ward, party, promise or source with no record: answer 404 here, before a loading.tsx streams a 200.
  const page = recordPageKey(pathname);
  if (page && (await isKnown[page.kind](page.key)) === false) return notFoundPage(request);
  const prefix = pathname.match(/^\/(en|ml)(?=\/|$)/)?.[1] as Lang | undefined;
  if (prefix) return withLang(request, NextResponse.next({ request: { headers: langHeaders(request) } }), prefix);

  // Old pages link "Home" to "/": keep a Malayalam reader in Malayalam.
  // shortcut: relies on the Referer header; a browser that strips it lands on English.
  const from = request.headers.get("referer");
  const fromV5 = from !== null && URL.canParse(from) && V5_ROUTES.test(new URL(from).pathname);
  if (fromV5 && request.cookies.get(LANG_COOKIE)?.value === "ml") {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/" ? "/ml" : `/ml${pathname}`;
    return NextResponse.redirect(url);
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
  return withLang(request, NextResponse.rewrite(url, { request: { headers: langHeaders(request) } }), "en");
}

export const config = {
  // Skip API routes, Next internals and files with an extension (art, favicon).
  // /admin is the staff console: no language prefix, no record checks.
  matcher: ["/((?!api|admin|_next|.*\\..*).*)"],
};
