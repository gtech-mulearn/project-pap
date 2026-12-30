import { NextResponse, type NextRequest } from "next/server";
import {
  candidateAddress,
  hasChanges,
  hasFundsPage,
  isKnownCandidate,
  isKnownContest,
  isKnownParty,
  isKnownPerson,
  isKnownPersonPromise,
  isKnownPlace,
  isKnownPromise,
  isKnownSource,
  isKnownWard,
  isKnownWork,
  movedPlace,
} from "@/lib/known-pages";
import { DISTRICTS } from "@/data/districts";
import { isApiPersonId } from "@/lib/api/slugs";
import { basePath, LANG_COOKIE, LANG_HEADER, localePath, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/routes";
import { SECURITY_HEADERS } from "@/lib/security-headers";

// v6 serves /mla/[slug] and /mp/[slug] with their tabs. The old /candidate/[slug] address and its v6 tabs still reach
// v6, which redirects them there, and so does /candidate/[API id] (CandidateView for anyone with no office page).
// Every other address below is an old (v5) page, deleted in #127: it only redirects.
const V5_ROUTES_ALL = /^\/(places|projects|source|wards)(\/|$)|^\/candidate\/[^/]+\/(?!(position|manifesto|projects|funds|sources|questions|declaration)\/?$)./;

/**
 * V6 Records pages (src/app/[lang]) under the old URLs, for API records: an API ID has a colon (pap-person:…), a
 * source a 12-character hash, and every local body's funds page is read from the API. The Figma sample records
 * (/candidate/mla/manifesto/piped-drinking-water, /projects/drinking-water-pipeline-phase-1, /source/kwa-alv-wo-2026-88) are gone.
 */
const API_ID = String.raw`[^/]*(?::|%3A)[^/]*`;
const V6_RECORDS = new RegExp(
  String.raw`^\/(candidate\/${API_ID}\/(declaration|manifesto(\/[^/]+)?)|projects\/${API_ID}|places\/[^/]+\/funds|source\/[0-9a-f]{12})\/?$`,
  "i",
);

/** An old (v5) address: the v5 sections, less the V6 record pages. */
export const V5_ROUTES = {
  test: (pathname: string) => V5_ROUTES_ALL.test(pathname) && !V6_RECORDS.test(pathname),
};

/** A v5 place or ward page's v6 address (/places/x → /place/x, /wards/x → /ward/x), or null. */
const OLD_PLACE = /^\/(places|wards)\/([^/]+)\/?$/;
export function v6PlacePath(pathname: string): string | null {
  const match = pathname.match(OLD_PLACE);
  return match ? `/${match[1] === "places" ? "place" : "ward"}/${match[2]}` : null;
}

/** /projects, /ml/projects and /projects?place=…: the list of works, which lives on Browse (#123). */
const PROJECTS_LIST = /^(?:\/(en|ml))?\/projects\/?$/;

/**
 * /district/[slug] for a slug that is not one of the 14 districts. Next answers it from /[lang]/[office]/[slug] once the
 * district route (dynamicParams = false) declines it, and that page's notFound() comes after [lang]/loading.tsx has
 * streamed a 200, so the middleware sends it to the global 404 first.
 */
export function isUnknownDistrict(pathname: string): boolean {
  const slug = pathname.match(/^(?:\/(?:en|ml))?\/district\/([^/]+)\/?$/)?.[1];
  return slug !== undefined && !DISTRICTS.some((district) => district.slug === slug);
}

/**
 * /anything/x: Next serves it from /[lang]/[office]/[slug] too, with the same 200 (#64). The sections that have pages
 * one level down; the others (/about, /browse, …) have none.
 */
const SECTIONS = /^\/(mla|mp|mayor|chairperson|president|councillor|member|place|places|ward|party|promise|source|projects|candidate|district|results)\//;
function isUnknownSection(pathname: string): boolean {
  const path = basePath(pathname);
  return /^\/[^/]+\/[^/]/.test(path) && !SECTIONS.test(path);
}

const PAGE_KEY =
  /^(?:\/(?:en|ml))?\/(?:(mla|mp|mayor|chairperson|president|councillor|member)\/([^/]+)(?:\/([^/]+))?|(place|ward|party|promise)\/([^/]+)|(source)\/([0-9a-fA-F]{12}))\/?$/;

/**
 * A page whose record the middleware checks before rendering: a person (/mla/[slug] and its tabs, /mp/…, /councillor/…),
 * a place (/place/[slug]), a ward (/ward/[slug]), a party (/party/[slug]), a promise (/promise/[id]) or a source (/source/[hash12]), with its slug decoded (an API ID key arrives as pap-person%3A…) and a person's tab.
 */
export function recordPageKey(pathname: string): { kind: "person" | "place" | "ward" | "party" | "promise" | "source"; key: string; tab?: string } | null {
  const m = pathname.match(PAGE_KEY);
  if (!m) return null;
  if (m[6]) return { kind: "source", key: m[7].toLowerCase() };
  if (m[1]) return { kind: "person", key: decoded(m[2]), ...(m[3] && { tab: m[3] }) };
  return { kind: m[4] as "place" | "ward" | "party" | "promise", key: decoded(m[5]) };
}

/** /candidate/[ID]/manifesto/[promise], /projects/[ID], /places/[slug]/funds, /results/[ID] and a source that is no hash: is there such a page? */
const DEEPER = /^\/(?:candidate\/([^/]+)\/manifesto\/([^/]+)|projects\/([^/]+)|places\/([^/]+)\/funds|results\/([^/]+)|source\/(?![0-9a-f]{12}\/?$)[^/]+)\/?$/i;
async function isKnownDeeper(pathname: string): Promise<boolean | null> {
  const m = basePath(pathname).match(DEEPER);
  if (!m) return null;
  const [, person, promise, work, funds, contest] = m.map((part) => part && decoded(part));
  if (person) return isKnownPersonPromise(person, promise);
  if (work) return isKnownWork(work);
  if (contest) return isKnownContest(contest);
  return funds ? hasFundsPage(funds) : false;
}

function decoded(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // a stray "%": keep the slug as written; it will not match a record
  }
}

/** Where /candidate/[slug or ID]/[tab] leads (candidateAddress); true for an ID on record, the page's own address. */
async function candidate(pathname: string, ahead: boolean): Promise<string | boolean | null> {
  const m = basePath(pathname).match(/^\/candidate\/([^/]+)(?:\/([^/]+))?\/?$/);
  if (!m) return null;
  const [key, tab] = [decoded(m[1]), m[2] ?? ""];
  if (!CANDIDATE_TABS.includes(tab)) return false;
  if (isApiPersonId(key)) return ahead || isKnownCandidate(key, tab);
  return candidateAddress(key, tab);
}
const CANDIDATE_TABS = ["", "position", "manifesto", "projects", "funds", "sources", "questions", "declaration"];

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

/**
 * A 301 for an address that has moved. Not kept by the browser (search engines still read it as permanent): the old
 * addresses follow the reader's language cookie, and a person's office changes at an election.
 */
function moved(request: NextRequest, path: string) {
  const url = new URL(path, request.url);
  url.search ||= request.nextUrl.search;
  return NextResponse.redirect(url, { status: 301, headers: { "Cache-Control": "no-store" } });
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
 * The old addresses redirect to the language in the cookie, so every page writes the language it shows. Only when it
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

/** Every page asks search engines not to list it, unless it is served from the real site's address, PAP_SITE_URL (#122). */
export async function middleware(request: NextRequest) {
  const response = await route(request);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  const site = process.env.PAP_SITE_URL;
  if (!site || new URL(site).host !== host) response.headers.set("X-Robots-Tag", "noindex");
  // On Cloudflare a redirect from here skips the headers of next.config.ts (#109).
  if (response.headers.has("location")) for (const { key, value } of SECURITY_HEADERS) response.headers.set(key, value);
  return response;
}

/** English is served at the bare path: "/" and "/why" render the /en pages. Malayalam lives under /ml. */
async function route(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Every place and ward has a v6 page: send the old address there, in the reader's language.
  const cookieLang: Lang = request.cookies.get(LANG_COOKIE)?.value === "ml" ? "ml" : "en";
  const place = v6PlacePath(pathname);
  if (place) {
    const old = recordPageKey(place);
    // An old ward address goes straight to the one with its year (#58).
    const ward = old?.kind === "ward" && (await movedPlace("ward", old.key));
    return moved(request, localePath(cookieLang, ward || place));
  }
  const projects = pathname.match(PROJECTS_LIST);
  if (projects) {
    const lang = (projects[1] as Lang | undefined) ?? cookieLang;
    return moved(request, localePath(lang, routes.projects({ ...Object.fromEntries(request.nextUrl.searchParams), category: "money" })));
  }
  // The other old addresses are Figma sample pages with no v6 twin: Home.
  if (V5_ROUTES.test(pathname)) return NextResponse.redirect(new URL(localePath(cookieLang, "/"), request.url));
  if (isUnknownDistrict(pathname) || isUnknownSection(pathname)) return notFoundPage(request);
  // No record behind the address: answer 404 here, before a loading.tsx streams a 200. The API not answering (null):
  // the page tries, and says so.
  const page = recordPageKey(pathname);
  const known = page && (await isKnown[page.kind](page.key, page.tab));
  if (page && known === false) {
    const address = (page.kind === "place" || page.kind === "ward") && (await movedPlace(page.kind, page.key));
    if (address) return moved(request, localePath(addressLang(pathname), address));
    if (address === false) return notFoundPage(request);
  }
  // A person under another office than theirs: /mla/hibi-eden/funds → /mp/hibi-eden/funds.
  const [, office, ...rest] = basePath(pathname).split("/");
  if (typeof known === "string" && known !== office) return moved(request, localePath(addressLang(pathname), `/${[known, ...rest].join("/")}`));
  // Not for the pages Next loads ahead for each link on screen (over 100 on a Projects tab): that would be an API call per
  // link, and the status matters only for a page opened by its address. Next hides its own prefetch header here.
  // A visit through the offline worker (public/sw.js) is "empty" too, but still a navigation.
  const ahead = request.headers.get("sec-fetch-dest") === "empty" && request.headers.get("sec-fetch-mode") !== "navigate";
  if (!ahead && (await isKnownDeeper(pathname)) === false) return notFoundPage(request);
  const changesOf = basePath(pathname) === routes.changes() && request.nextUrl.searchParams.get("id");
  if (changesOf && !ahead && (await hasChanges(changesOf)) === false) return notFoundPage(request);
  // A person by slug: to their office's page, or their address by ID. A search for a name several people have is no move.
  const address = await candidate(pathname, ahead);
  if (address === false) return notFoundPage(request);
  if (typeof address === "string") {
    const to = localePath(addressLang(pathname), address);
    return address.startsWith(routes.search) ? NextResponse.redirect(new URL(to, request.url)) : moved(request, to);
  }
  const prefix = pathname.match(/^\/(en|ml)(?=\/|$)/)?.[1] as Lang | undefined;
  if (prefix) return withLang(request, NextResponse.next({ request: { headers: langHeaders(request) } }), prefix);

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/en" : `/en${pathname}`;
  return withLang(request, NextResponse.rewrite(url, { request: { headers: langHeaders(request) } }), "en");
}

export const config = {
  // Skip API routes, Next internals and files with an extension (art, favicon).
  // /admin is the staff console: no language prefix, no record checks.
  matcher: ["/((?!api|admin|_next|.*\\..*).*)"],
};
