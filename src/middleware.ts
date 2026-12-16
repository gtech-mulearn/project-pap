import { NextResponse, type NextRequest } from "next/server";
import { PILOT_DISTRICT } from "@/components/sections/places/trail";
import { DISTRICTS } from "@/data/districts";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";

// v6 serves /mla/[slug] and /mp/[slug] with their tabs. The old /candidate/[slug] address and its v6 tabs still reach
// v6, which redirects them there, and so does /candidate/[API id] (CandidateView for anyone with no office page);
// a person's other /candidate/ sub-pages are still v5.
const V5_ROUTES_ALL = /^\/(browse|places|projects|source|wards)(\/|$)|^\/candidate\/[^/]+\/(?!(position|manifesto|projects|funds|sources|questions)\/?$)./;

/**
 * V6 Records pages (src/app/[lang]) under the old URLs, for API records: an API ID has a colon (pap-person:…), a
 * source a 12-character hash, and every local body's funds page is read from the API. The Figma sample records
 * (/candidate/mla/declaration, /projects/drinking-water-pipeline-phase-1, /source/kwa-alv-wo-2026-88) stay on v5.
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
 * Browse and the projects list on the pilot district, and the Figma sample pages (no v6 twin) on Home.
 */
export function v6Replacement(pathname: string, search: URLSearchParams): string {
  const place = search.get("place");
  if (/^\/projects\/?$/.test(pathname) && place) return `/place/${encodeURIComponent(place)}`;
  if (/^\/(browse|projects)\/?$/.test(pathname)) return `/district/${PILOT_DISTRICT}`;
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

/** The old (v5) pages read the language from the cookie, so every v6 page writes the language it shows. */
function withLang(response: NextResponse, lang: Lang) {
  response.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return response;
}

/** English is served at the bare path: "/" and "/why" render the /en pages. Malayalam lives under /ml. */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Every place and ward has a v6 page: send the old address there, in the reader's language.
  const moved = v6PlacePath(pathname);
  if (moved) {
    const url = request.nextUrl.clone();
    url.pathname = request.cookies.get(LANG_COOKIE)?.value === "ml" ? `/ml${moved}` : moved;
    return NextResponse.redirect(url);
  }
  // Every page is on v6 now: send what is left of v5 to its v6 replacement.
  if (V5_ROUTES.test(pathname)) {
    const url = request.nextUrl.clone();
    const to = v6Replacement(pathname, url.searchParams);
    url.pathname = request.cookies.get(LANG_COOKIE)?.value === "ml" ? (to === "/" ? "/ml" : `/ml${to}`) : to;
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (isUnknownDistrict(pathname)) {
    // No route matches /_not-found, so Next renders global-not-found.tsx with status 404.
    const url = request.nextUrl.clone();
    url.pathname = "/_not-found";
    return NextResponse.rewrite(url);
  }
  const prefix = pathname.match(/^\/(en|ml)(?=\/|$)/)?.[1] as Lang | undefined;
  if (prefix) return withLang(NextResponse.next(), prefix);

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
  return withLang(NextResponse.rewrite(url), "en");
}

export const config = {
  // Skip API routes, Next internals and files with an extension (art, favicon).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
